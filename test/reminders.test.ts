// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { setLanguage } from '../src/lib/i18n'
import { defaultsFor, saveSettings } from '../src/lib/prayer'
import { refreshReminders, reminderState, saveReminderOptions, schedule, sendTest, turnOff, turnOn, checkReminders } from '../src/lib/reminders'
import { restore } from '../src/lib/store'
import { connect, disconnect } from '../src/lib/sync'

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
afterEach(() => { disconnect(); vi.unstubAllGlobals() })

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
  await turnOff()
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
