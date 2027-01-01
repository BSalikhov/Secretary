// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { addBook, bookOf, savePlace } from '../src/lib/books'
import { setFast, setRamadanDates } from '../src/lib/fasting'
import { setLanguage } from '../src/lib/i18n'
import { defaultsFor, saveSettings } from '../src/lib/prayer'
import { footballState, readDeadlines, readingReminder, readingState, refreshReminders, reminderState, saveDeadlineReminder, saveReadingReminder, saveReminderOptions, schedule, sendTest, turnOff, turnOn, checkReminders } from '../src/lib/reminders'
import { restore } from '../src/lib/store'
import { connect, forget } from '../src/lib/sync'

/** 13:00 in Tashkent on 31 December 2026. */
const ONE = new Date(Date.UTC(2026, 11, 31, 8))
const clock = (ms: number) => new Date(ms).toLocaleTimeString('en-GB', { timeZone: 'Asia/Tashkent', hour: '2-digit', minute: '2-digit' })
const inTashkent = () => saveSettings({ place: { city: 'tashkent' }, ...defaultsFor('UZ') })

let calls: { path: string; body: any }[], subscription: any, permission: string, status: number
function browser() {
  vi.stubGlobal('Notification', { get permission() { return permission }, requestPermission: async () => permission })
  vi.stubGlobal('PushManager', class {})
  const pushManager = {
    getSubscription: async () => subscription,
    subscribe: async (o: any) => (subscription = {
      endpoint: 'https://web.push.apple.com/me', options: { applicationServerKey: o.applicationServerKey.buffer },
      toJSON: () => ({ endpoint: 'https://web.push.apple.com/me', keys: { p256dh: 'p', auth: 'a' } }),
      unsubscribe: async () => { subscription = null; return true },
    }),
  }
  vi.stubGlobal('navigator', { ...navigator, userAgent: 'iPhone', serviceWorker: { ready: Promise.resolve({ pushManager }) } })
  vi.stubGlobal('fetch', async (path: string, init: RequestInit) => {
    calls.push({ path, body: init.body ? JSON.parse(init.body as string) : undefined })
    const ok = path === '/api/push' && !init.body ? { key: 'BAAB' } : path === '/api/sync' ? { records: [], seq: 0 } : path === '/api/backups' ? { backups: [] } : { ok: true }
    return Response.json(ok, { status: path.startsWith('/api/push') ? status : 200 })
  })
}
const pushes = () => calls.filter(c => c.path === '/api/push' && c.body)
beforeEach(() => { restore([]); localStorage.clear(); setLanguage('en'); calls = []; subscription = null; permission = 'granted'; status = 200; browser() })
afterEach(() => { forget(); vi.unstubAllGlobals() })

test('plans a reminder at each prayer, and one near its end unless it is marked', () => {
  inTashkent()
  const day = schedule(ONE).filter(r => r.at < Date.UTC(2027, 0, 1, 3)).map(r => [clock(r.at), r.title, r.body, r.unless])
  expect(day).toEqual([
    ['14:52', 'Dhuhr: 30 min left', 'Not marked yet. Its time ends at 15:22.', 'prayer:2026-12-31:dhuhr'],
    ['15:22', 'Asr, 15:22', 'Until 17:07', undefined],
    ['16:37', 'Asr: 30 min left', 'Not marked yet. Its time ends at 17:07.', 'prayer:2026-12-31:asr'],
    ['17:07', 'Maghrib, 17:07', 'Until 18:29', undefined],
    ['17:59', 'Maghrib: 30 min left', 'Not marked yet. Its time ends at 18:29.', 'prayer:2026-12-31:maghrib'],
    ['18:29', 'Isha, 18:29', 'Until 06:23', undefined],
    ['23:15', 'Isha is not marked yet', 'The middle of the night is at 23:45.', 'prayer:2026-12-31:isha'],
    ['06:23', 'Fajr, 06:23', 'Until 07:49', undefined],
    ['07:19', 'Fajr: 30 min left', 'Not marked yet. Its time ends at 07:49.', 'prayer:2027-01-01:fajr'],
  ])
})
test('the second reminder replaces the first one on screen', () => {
  inTashkent()
  const asr = schedule(ONE).filter(r => r.title.startsWith('Asr')).slice(0, 2)
  expect(asr[0]!.tag).toBe(asr[1]!.tag)
})
test('covers a month, within what the server takes', () => {
  inTashkent()
  const all = schedule(ONE)
  expect(all.length).toBeLessThanOrEqual(500)
  expect(all.at(-1)!.at - ONE.getTime()).toBeGreaterThan(28 * 864e5)
})
test('follows the choices: only some prayers, no second reminder', () => {
  inTashkent()
  saveReminderOptions({ prayers: ['fajr'], before: 0 })
  expect(new Set(schedule(ONE).map(r => r.title.split(',')[0]))).toEqual(new Set(['Fajr']))
  saveReminderOptions({ start: false, before: 15 })
  expect(schedule(ONE)[0]).toMatchObject({ title: 'Fajr: 15 min left' })
})
/** 13:00 in Tashkent on 7 February 2027, the day before Ramadan. */
const EVE = new Date(Date.UTC(2027, 1, 7, 8))
const fasting = (now = EVE) => schedule(now).filter(r => /^(Suhoor|Time to break)/.test(r.title))
const dayOf = (r: { at: number }) => new Date(r.at + 5 * 36e5).toISOString().slice(0, 10)
test('in Ramadan, reminds an hour before Fajr and at sunset', () => {
  inTashkent()
  const all = schedule(EVE), first = all.filter(r => dayOf(r) === '2027-02-08')
  const fajr = first.find(r => r.title.startsWith('Fajr, '))!, [suhoor, sunset] = fasting()
  expect(fajr.at - suhoor!.at).toBe(60 * 60_000)
  expect(suhoor).toMatchObject({ title: `Suhoor ends at ${clock(fajr.at)}`, body: '60 min left. Day 1 of 29 of Ramadan.', until: fajr.at, tag: fajr.tag, unless: 'fast:2027-02-08' })
  expect(sunset!.title).toBe(`Time to break your fast, ${clock(sunset!.at)}`)
  expect(sunset!.body).toMatch(/^Maghrib is until \d\d:\d\d\.$/)
  // One notification at sunset, not two.
  expect(first.filter(r => r.at === sunset!.at)).toHaveLength(1)
  expect(fasting()).toHaveLength(58)
  expect(all.length).toBeLessThanOrEqual(500)
})
test('there are no fasting reminders outside Ramadan', () => {
  inTashkent()
  expect(fasting(ONE)).toEqual([])
  expect(new Set(fasting().map(dayOf))).not.toContain('2027-03-09')
})
test('fasting reminders follow the choices, whatever the prayers', () => {
  inTashkent()
  saveReminderOptions({ prayers: [], suhoor: 30, sunset: false })
  expect(schedule(EVE)).toHaveLength(29)
  expect(schedule(EVE)[0]!.body).toContain('30 min left')
  saveReminderOptions({ suhoor: 0, sunset: true })
  expect(schedule(EVE)).toHaveLength(29)
  // Without the one at sunset, Maghrib has its own again.
  saveReminderOptions({ prayers: ['maghrib'], sunset: false })
  expect(schedule(EVE).filter(r => r.title.startsWith('Maghrib, '))).toHaveLength(30)
})
test('a day that is missed or left out has no fasting reminders', () => {
  inTashkent()
  setFast('2027-02-08', 'out'); setFast('2027-02-09', 'missed'); setFast('2027-02-10', 'fasted')
  expect(dayOf(fasting()[0]!)).toBe('2027-02-10')
  expect(schedule(EVE).some(r => dayOf(r) === '2027-02-08' && r.title.startsWith('Maghrib, '))).toBe(true)
})
test('corrected dates and marked days send a new plan', async () => {
  inTashkent(); await connect('k'); await turnOn(EVE)
  setRamadanDates(1448, '2027-02-09', 29); await refreshReminders(EVE)
  expect(pushes()).toHaveLength(2)
  expect(dayOf(pushes()[1]!.body.reminders.find((r: any) => r.title.startsWith('Suhoor')))).toBe('2027-02-09')
  setFast('2027-02-09', 'missed'); await refreshReminders(EVE)
  expect(pushes()).toHaveLength(3)
  // A day kept changes nothing.
  setFast('2027-02-10', 'fasted'); await refreshReminders(EVE)
  expect(pushes()).toHaveLength(3)
})
test('no place, no reminders', () => { expect(schedule(ONE)).toEqual([]) })

test('tells what is missing, one thing at a time', async () => {
  const state = async () => { await checkReminders(); return reminderState.value }
  expect(await state()).toBe('needsSync')
  await connect('k')
  expect(await state()).toBe('off')
  permission = 'denied'
  expect(await state()).toBe('denied')
  delete (globalThis as any).PushManager
  expect(await state()).toBe('install')
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
  expect(await state()).toBe('unsupported')
  vi.stubEnv('VITE_NO_SERVER', '1')
  expect(await state()).toBe('needsServer')
  vi.unstubAllEnvs()
})
test('turning on subscribes and sends the month; turning off stops both sides', async () => {
  inTashkent(); await connect('k')
  await turnOn(ONE)
  expect(reminderState.value).toBe('on')
  expect(pushes()).toHaveLength(1)
  expect(pushes()[0]!.body).toMatchObject({ subscription: { endpoint: 'https://web.push.apple.com/me' } })
  expect(pushes()[0]!.body.reminders[0].title).toBe('Dhuhr: 30 min left')
  await sendTest()
  expect(calls.at(-1)).toMatchObject({ path: '/api/push/test', body: { title: 'Reminders work' } })
  await turnOff(ONE)
  expect(reminderState.value).toBe('off')
  expect(subscription).toBeNull()
  expect(calls.at(-1)).toEqual({ path: '/api/push/remove', body: { endpoint: 'https://web.push.apple.com/me' } })
})
test('refusing permission is not an error', async () => {
  inTashkent(); await connect('k')
  permission = 'denied'
  await turnOn(ONE)
  expect(reminderState.value).toBe('denied')
  expect(pushes()).toEqual([])
})
test('if the server can\'t be reached, it stays off and says so', async () => {
  inTashkent(); await connect('k')
  status = 500
  await expect(turnOn(ONE)).rejects.toThrow()
  expect(reminderState.value).toBe('off')
})
test('sends a new plan only when something changed', async () => {
  inTashkent(); await connect('k'); await turnOn(ONE)
  await refreshReminders(ONE)
  expect(pushes()).toHaveLength(1)
  saveSettings({ adjust: { asr: 5 } }); await refreshReminders(ONE)
  expect(pushes()).toHaveLength(2)
  setLanguage('ru'); await refreshReminders(ONE)
  expect(pushes()[2]!.body.reminders[0].title).toBe('Зухр: осталось 30 мин')
  await refreshReminders(new Date(ONE.getTime() + 864e5))
  expect(pushes()).toHaveLength(4)
})
test('a failed update is sent again next time', async () => {
  inTashkent(); await connect('k'); await turnOn(ONE)
  status = 500
  saveReminderOptions({ before: 15 }); await refreshReminders(ONE)
  status = 200
  await refreshReminders(ONE)
  expect(pushes()).toHaveLength(3)
})
test('a subscription the phone dropped is noticed', async () => {
  inTashkent(); await connect('k'); await turnOn(ONE)
  subscription = null
  await refreshReminders(ONE)
  expect(reminderState.value).toBe('off')
})

const DAY = '2026-12-31'
const reading = () => addBook({ title: 'Ötkan kunlar', unit: 'page', total: 384, from: 142, state: 'reading' }, DAY)
test('a reading reminder comes each day at the chosen time, unless something was read', () => {
  const id = reading()
  expect(readingReminder.value.time).toBe('21:30')
  saveReadingReminder('22:05')
  const all = schedule(ONE, ['books'])
  expect(all).toHaveLength(30)
  expect(new Date(all[0]!.at)).toEqual(new Date(2026, 11, 31, 22, 5))
  expect(all[0]).toMatchObject({ title: 'Ötkan kunlar', body: 'You stopped at page 142.', unless: 'read:2026-12-31', open: '#/books', tag: 'books' })
  savePlace(bookOf(id)!, 150, DAY, 'The letter arrives')
  expect(schedule(ONE, ['books'])[0]!.body).toBe('You stopped at page 150: The letter arrives')
  savePlace(bookOf(id)!, 160, DAY)
  expect(schedule(ONE, ['books'])[0]!.body).toBe('You stopped at page 160.')
})
test('without a book being read it suggests the next one, and without any it stays quiet', () => {
  expect(schedule(ONE, ['books'])).toEqual([])
  addBook({ title: 'Deep Work', unit: 'page', state: 'next' }, DAY)
  expect(schedule(ONE, ['books'])[0]).toMatchObject({ title: 'Deep Work', body: 'It is next on your list.' })
})
test('a long title and note fit what the server takes', () => {
  const id = addBook({ title: 'я'.repeat(500), unit: 'page', state: 'reading' }, DAY)
  savePlace(bookOf(id)!, 1, DAY, 'я'.repeat(900))
  const [r] = schedule(ONE, ['books'])
  expect([r!.title.length <= 200, r!.body.length <= 400]).toEqual([true, true])
})
test('everything together is within what the server takes', () => {
  inTashkent(); reading()
  expect(schedule(EVE, ['prayer', 'books']).length).toBeLessThanOrEqual(500)
})
test('turning on one kind does not turn on the other', async () => {
  inTashkent(); reading(); await connect('k')
  await turnOn(ONE, 'books')
  expect([reminderState.value, readingState.value]).toEqual(['off', 'on'])
  expect(new Set(pushes()[0]!.body.reminders.map((r: any) => r.tag))).toEqual(new Set(['books']))
  await turnOn(ONE)
  expect([reminderState.value, readingState.value]).toEqual(['on', 'on'])
  await turnOff(ONE)
  expect([reminderState.value, readingState.value]).toEqual(['off', 'on'])
  expect(subscription).not.toBeNull()
  expect(new Set(pushes().at(-1)!.body.reminders.map((r: any) => r.tag))).toEqual(new Set(['books']))
  await turnOff(ONE, 'books')
  expect(subscription).toBeNull()
  expect(readingState.value).toBe('off')
})
test('a device that had prayer reminders before keeps them, without reading ones', async () => {
  inTashkent(); await connect('k'); await turnOn(ONE)
  localStorage.removeItem('secretary.reminderTopics')
  await checkReminders()
  expect([reminderState.value, readingState.value]).toEqual(['on', 'off'])
})
test('if the other kind can\'t be sent when one is turned off, nothing changes', async () => {
  inTashkent(); reading(); await connect('k'); await turnOn(ONE); await turnOn(ONE, 'books')
  status = 500
  await expect(turnOff(ONE)).rejects.toThrow()
  expect(reminderState.value).toBe('on')
})
test('a new page sends a new plan, so the reminder names the right one', async () => {
  const id = reading(); await connect('k'); await turnOn(ONE, 'books')
  savePlace(bookOf(id)!, 150, DAY); await refreshReminders(ONE)
  expect(pushes()).toHaveLength(2)
  expect(pushes()[1]!.body.reminders[0].body).toContain('150')
  await refreshReminders(ONE)
  expect(pushes()).toHaveLength(2)
})
test('signing out stops every kind, so nothing reaches the next person', async () => {
  inTashkent(); reading(); await connect('k'); await turnOn(ONE); await turnOn(ONE, 'books')
  await turnOff(ONE, 'all')
  expect(subscription).toBeNull()
  expect([reminderState.value, readingState.value]).toEqual(['off', 'off'])
})

test('a deadline is announced the evening before and two hours before', () => {
  localStorage.setItem('secretary.fplDeadlines', JSON.stringify([[20, Date.UTC(2027, 0, 5, 18)], [21, Date.UTC(2027, 0, 12, 18, 30)], [30, Date.UTC(2027, 2, 16, 18)]]))
  readDeadlines()
  const local = (ms: number) => { const d = new Date(ms); return [d.getDate(), d.getHours(), d.getMinutes()] }
  const plan = schedule(ONE, ['football'])
  expect(plan.map(r => local(r.at))).toEqual([[4, 20, 0], local(Date.UTC(2027, 0, 5, 16)), [11, 20, 0], local(Date.UTC(2027, 0, 12, 16, 30))])
  expect(plan[0]).toMatchObject({ open: '#/fantasy', tag: 'football', until: Date.UTC(2027, 0, 5, 18) })
  saveDeadlineReminder({ evening: false })
  expect(schedule(ONE, ['football'])).toHaveLength(2)
  expect(schedule(ONE, ['prayer'])).toEqual([])
})
test('football is turned on and off without the others, and a moved deadline is sent again', async () => {
  localStorage.setItem('secretary.fplDeadlines', JSON.stringify([[20, Date.UTC(2027, 0, 5, 18)]])); readDeadlines()
  await connect('key')
  await turnOn(ONE, 'football')
  expect([footballState.value, reminderState.value, readingState.value]).toEqual(['on', 'off', 'off'])
  expect(pushes().at(-1)!.body.reminders).toHaveLength(2)
  const count = pushes().length
  await refreshReminders(ONE)
  expect(pushes()).toHaveLength(count)
  localStorage.setItem('secretary.fplDeadlines', JSON.stringify([[20, Date.UTC(2027, 0, 5, 19)]])); readDeadlines()
  await refreshReminders(ONE)
  expect(pushes().at(-1)!.body.reminders.at(-1).at).toBe(Date.UTC(2027, 0, 5, 17))
  await turnOff(ONE, 'football')
  expect(footballState.value).toBe('off')
})
