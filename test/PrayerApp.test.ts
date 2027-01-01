// @vitest-environment happy-dom
import { render, waitFor, within } from '@testing-library/vue'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { owed } from '../src/lib/makeup'
import { defaultsFor, markOf, prayerSettings, PRAYERS, saveSettings, setMark } from '../src/lib/prayer'
import App from '../src/ui/App.vue'
import { now, startApp, toast } from '../src/ui/state'
import { click, pick, reset, screen } from './ui'

startApp()
const day = '2026-12-31'
/** 13:00 in Tashkent, during Dhuhr. */
const ONE = new Date(Date.UTC(2026, 11, 31, 8))
beforeEach(() => reset(ONE))
afterEach(async () => {
  vi.unstubAllGlobals()
  ;(await import('../src/lib/sync')).disconnect()
  localStorage.removeItem('secretary.reminders')
  localStorage.setItem('secretary.remindersHint', 'no')
})
const open = (hash = '#/prayer', tashkent = true) => {
  if (tashkent) saveSettings({ place: { city: 'tashkent' }, ...defaultsFor('UZ') })
  location.hash = hash
  dispatchEvent(new Event('hashchange'))
  return render(App)
}
const row = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) })
const href = (name: string | RegExp) => screen.getByRole('link', { name }).getAttribute('href')

test('without a place, prayers can be marked at once and setup is one step', async () => {
  open('#/prayer', false)
  screen.getByRole('heading', { name: 'Where do you pray?' })
  await click(/^Fajr/)
  await click('Late')
  expect(markOf(day, 'fajr')).toBe('late')
  await pick('City', 'Tashkent')
  expect(prayerSettings()).toMatchObject({ place: { city: 'tashkent' }, method: 'uzbekistan', hanafi: true })
  await waitFor(() => expect(screen.queryByRole('heading', { name: 'Where do you pray?' })).toBeNull())
  expect(row('Fajr').textContent).toContain('06:23')
})
test('shows the next prayer and how long until it', () => {
  open()
  screen.getByText('in 2 h 22 min')
  expect(row('Dhuhr').textContent).toContain('Now, until 15:22')
})
test('one tap marks the prayer whose time it is', async () => {
  open()
  await click(/^Dhuhr/)
  expect(markOf(day, 'dhuhr')).toBe('ontime')
  expect(row('Dhuhr').textContent).toContain('On time')
})
test('an earlier prayer asks how it went; a missed one is owed', async () => {
  open()
  expect(row('Fajr').textContent).toContain('Not marked')
  await click(/^Fajr/)
  expect(markOf(day, 'fajr')).toBeUndefined()
  await click('Missed')
  expect(owed().fajr).toBe(1)
  expect(toast.value!.text).toBe('Added to the prayers to make up')
  expect(screen.queryByRole('button', { name: 'Late' })).toBeNull()
})
test('a prayer whose time has not come can\'t be marked', () => {
  open()
  expect(row('Asr')).toHaveProperty('disabled', true)
})
test('a mark can be changed and cleared', async () => {
  setMark(day, 'dhuhr', 'ontime')
  open()
  await click(/^Dhuhr/)
  expect(screen.getByRole('button', { name: 'On time' }).getAttribute('aria-pressed')).toBe('true')
  await click('Late')
  expect(markOf(day, 'dhuhr')).toBe('late')
  await click(/^Dhuhr/)
  await click('Clear')
  expect(markOf(day, 'dhuhr')).toBeUndefined()
})
test('a forgotten day can be filled with one tap, keeping what was marked', async () => {
  setMark('2026-12-30', 'asr', 'missed')
  open()
  expect(href('Yesterday: 4 not marked')).toBe('#/prayer/2026-12-30')
  location.hash = '#/prayer/2026-12-30'
  dispatchEvent(new Event('hashchange'))
  await click('The rest were on time')
  expect(PRAYERS.map(p => markOf('2026-12-30', p))).toEqual(['ontime', 'ontime', 'missed', 'ontime', 'ontime'])
  toast.value!.undo!()
  expect(markOf('2026-12-30', 'fajr')).toBeUndefined()
})
test('a new user is not asked about yesterday', () => {
  open()
  expect(screen.queryByText(/^Yesterday/)).toBeNull()
})
test('after midnight, yesterday\'s Isha can still be prayed on time', async () => {
  open()
  now.value = new Date(Date.UTC(2026, 11, 31, 0, 30)) // 05:30 in Tashkent
  await click(/^Isha, yesterday/)
  expect(markOf('2026-12-30', 'isha')).toBe('ontime')
  await waitFor(() => expect(screen.queryByRole('button', { name: /^Isha, yesterday/ })).toBeNull())
})
test('prayers to make up are counted and made up one by one', async () => {
  setMark('2026-12-29', 'asr', 'missed'); setMark('2026-12-30', 'asr', 'missed')
  open('#/prayer/makeup')
  screen.getByText('2 left')
  await click('I made up one: Asr')
  await screen.findByText('1 left')
  await click('Undo')
  await screen.findByText('2 left')
  expect(screen.queryByRole('button', { name: 'I made up one: Fajr' })).toBeNull()
})
test('older missed prayers can be entered', async () => {
  open('#/prayer/makeup')
  screen.getByText('Nothing to make up')
  const input = screen.getByLabelText('Fajr') as HTMLInputElement
  input.value = '12'
  input.dispatchEvent(new Event('change'))
  await screen.findByText('12 left')
})
const enter = (label: string, value: string) => {
  const el = screen.getByLabelText(label) as HTMLInputElement
  el.value = value
  el.dispatchEvent(new Event('input')); el.dispatchEvent(new Event('change'))
}
test('calculates skipped prayers from two dates, and adds them', async () => {
  setMark('2026-12-10', 'fajr', 'ontime')
  open('#/prayer/makeup')
  await click(/^Calculate by dates/)
  const sheet = within(screen.getByRole('dialog'))
  expect((screen.getByLabelText('To') as HTMLInputElement).value).toBe('2026-12-09')
  expect(screen.getByRole('button', { name: 'Add to make up' })).toHaveProperty('disabled', true)
  enter('From', '2026-12-01')
  await sheet.findByText('45 prayers')
  sheet.getByText('9 days, both dates included')
  await click('Dhuhr 9', 'checkbox')
  await sheet.findByText('36 prayers')
  await click('Half', 'radio')
  await sheet.findByText('20 prayers')
  enter('Days to leave out', '5')
  await sheet.findByText('8 prayers')
  await click('Add to make up')
  await screen.findByText('8 prayers to make up')
  expect(owed()).toEqual({ fajr: 2, dhuhr: 0, asr: 2, maghrib: 2, isha: 2 })
  await click(/^1 Dec to 9 Dec 2026/)
  await click('Remove')
  await waitFor(() => expect(owed().fajr).toBe(0))
  await click('Undo')
  await waitFor(() => expect(owed().fajr).toBe(2))
})
test('the calculator says what is wrong with the dates', async () => {
  open('#/prayer/makeup')
  await click(/^Calculate by dates/)
  enter('From', '2026-12-20'); enter('To', '2026-12-10')
  await screen.findByText('The first date is after the last one.')
  enter('To', '2026-12-31')
  await screen.findByText('Choose dates up to yesterday. Today is not over yet.')
  expect(screen.getByRole('button', { name: 'Add to make up' })).toHaveProperty('disabled', true)
})
test('the calculator explains what is counted already, and offers to replace typed numbers', async () => {
  const { savePeriod, setEarlier } = await import('../src/lib/makeup')
  savePeriod({ from: '2026-12-01', to: '2026-12-02', prayers: [...PRAYERS], share: 100, leaveOut: 0 })
  setEarlier('fajr', 300)
  open('#/prayer/makeup')
  await click(/^Calculate by dates/)
  enter('From', '2026-12-01'); enter('To', '2026-12-03')
  await screen.findByText('5 prayers')
  screen.getByText('10 more are already marked or added, so they are not counted again.')
  await click(/^Replace the numbers I typed/, 'checkbox')
  await click('Add to make up')
  await waitFor(() => expect(owed().fajr).toBe(3))
})
test('history shows each day and names the prayer missed most', () => {
  setMark('2026-12-30', 'fajr', 'missed'); setMark('2026-12-29', 'fajr', 'missed'); setMark('2026-12-30', 'asr', 'ontime')
  open('#/prayer/history')
  screen.getByRole('heading', { name: 'December 2026' })
  expect(href('Wednesday 30 December, 1 of 5 prayed')).toBe('#/prayer/2026-12-30')
  screen.getByText('Fajr is the one you miss most.')
  screen.getByText('1 of 1 on time')
  expect(href('Previous month')).toBe('#/prayer/history/2026-11')
})
test('days in a row are shown only once there are some', async () => {
  open('#/prayer/history')
  expect(screen.queryByText(/in a row/)).toBeNull()
  for (const d of ['2026-12-29', '2026-12-30']) PRAYERS.forEach(p => setMark(d, p, 'ontime'))
  await screen.findByText('2 days in a row with all five on time')
})
test('method, Asr and minutes can be changed, and show their effect', async () => {
  open('#/prayer/times')
  const fajr = () => within(screen.getByRole('listitem', { name: 'Fajr' }))
  fajr().getByText('06:23')
  await click('Fajr: one minute later')
  await waitFor(() => fajr().getByText('06:24'))
  fajr().getByText('+1')
  await pick('Calculation method', 'Muslim World League')
  expect(prayerSettings().method).toBe('mwl')
  await pick('Asr by school', 'Standard (Shafi, Maliki, Hanbali)')
  expect(prayerSettings().hanafi).toBe(false)
})
test('finds the place from the device', async () => {
  vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition: (ok: any) => ok({ coords: { latitude: 41.311, longitude: 69.279 } }) } })
  open('#/prayer', false)
  await click('Use my location')
  expect(prayerSettings()).toMatchObject({ place: { lat: 41.31, lng: 69.28 }, method: 'uzbekistan' })
})
test('says what to do when the location is refused', async () => {
  vi.stubGlobal('navigator', { ...navigator, geolocation: { getCurrentPosition: (_: any, fail: any) => fail({ code: 1 }) } })
  open('#/prayer', false)
  await click('Use my location')
  expect((await screen.findByRole('alert')).textContent).toContain('choose a city')
})
test('its tile in the menu tells the next prayer', async () => {
  open('')
  expect(href(/^Prayer/)).toBe('#/prayer')
  screen.getByText('Asr in 2 h 22 min')
  screen.getByText('0 of 5 prayed')
})
test('sunrise stands between Fajr and Dhuhr as the end of Fajr, and can\'t be marked', () => {
  const { container } = open()
  const rows = [...container.querySelectorAll('.prayers > li')].map(li => li.textContent!.replace(/\s+/g, ' ').trim())
  expect(rows[1]).toBe('Sunrise, Fajr ends 07:49')
  expect(rows[0]).toContain('Fajr')
  expect(rows[2]).toContain('Dhuhr')
  expect(screen.queryByRole('button', { name: /^Sunrise/ })).toBeNull()
})
test('without a place there is no sunrise line', () => {
  open('#/prayer', false)
  expect(screen.queryByText(/^Sunrise/)).toBeNull()
})

/** What the device allows. Everything beyond that is tested in reminders.test.ts. */
async function device(can: { push?: boolean; permission?: string; sync?: boolean }) {
  const { connect } = await import('../src/lib/sync')
  let subscription: any = null
  vi.stubGlobal('fetch', async (path: string, init: RequestInit) => Response.json(
    path === '/api/push' && !init.body ? { key: 'BAAB' } : path === '/api/sync' ? { records: [], seq: 0 } : { backups: [], ok: true }))
  const pushManager = {
    getSubscription: async () => subscription,
    subscribe: async () => (subscription = { endpoint: 'https://p.example', options: {}, toJSON: () => ({}), unsubscribe: async () => { subscription = null } }),
  }
  vi.stubGlobal('navigator', { ...navigator, userAgent: 'iPhone', serviceWorker: { ready: Promise.resolve({ pushManager }) } })
  if (can.push) {
    vi.stubGlobal('PushManager', class {})
    vi.stubGlobal('Notification', { permission: can.permission ?? 'default', requestPermission: async () => 'granted' })
  }
  if (can.sync) await connect('k')
}
test('reminders: on an iPhone in Safari, explains how to install first', async () => {
  await device({})
  open('#/prayer/reminders')
  await screen.findByText('On iPhone, reminders work only when the app is on the Home Screen.')
  expect(screen.getAllByRole('listitem').map(l => l.textContent)).toContain('Choose Add to Home Screen.')
  expect(screen.queryByRole('button', { name: 'Turn on reminders' })).toBeNull()
})
test('reminders: needs sync, and links to it', async () => {
  await device({ push: true })
  open('#/prayer/reminders')
  await waitFor(() => expect(href('Open Settings')).toBe('#/settings'))
})
test('reminders: needs a place first', async () => {
  await device({ push: true, sync: true })
  open('#/prayer/reminders', false)
  await waitFor(() => expect(href('Choose a place')).toBe('#/prayer/times'))
})
test('reminders: turned on, adjusted, tested and turned off', async () => {
  const { reminderOptions } = await import('../src/lib/reminders')
  await device({ push: true, sync: true })
  open('#/prayer/reminders')
  await click('Turn on reminders')
  await screen.findByText('Reminders are on for this device.')
  await pick('If it is not marked, before its time ends', '15 min before')
  await click('When a prayer begins', 'checkbox')
  await click('Dhuhr', 'checkbox')
  await pick('In Ramadan, before Fajr', '45 min before')
  await click('In Ramadan, at sunset', 'checkbox')
  expect(reminderOptions.value).toEqual({ start: false, before: 15, prayers: ['fajr', 'asr', 'maghrib', 'isha'], suhoor: 45, sunset: false })
  await click('Send a test')
  await waitFor(() => expect(toast.value!.text).toBe('Test sent. It should appear in a few seconds.'))
  await click('Turn off on this device')
  await screen.findByRole('button', { name: 'Turn on reminders' })
})
test('reminders: blocked notifications say where to allow them', async () => {
  await device({ push: true, sync: true, permission: 'denied' })
  open('#/prayer/reminders')
  await screen.findByText(/^Notifications are blocked/)
})
test('today suggests reminders once, and a bell always leads to them', async () => {
  localStorage.removeItem('secretary.remindersHint')
  await device({ push: true, sync: true })
  const { unmount } = open('#/prayer')
  await waitFor(() => expect(href('Turn on reminders')).toBe('#/prayer/reminders'))
  await click('Not now')
  expect(screen.queryByRole('link', { name: 'Turn on reminders' })).toBeNull()
  unmount()
  open('#/prayer')
  expect(screen.queryByRole('link', { name: 'Turn on reminders' })).toBeNull()
  expect(screen.getAllByRole('link', { name: 'Reminders' })[0]!.getAttribute('href')).toBe('#/prayer/reminders')
})
