import { beforeEach, expect, test } from 'vitest'
import { makeUpOne, owed, setEarlier } from '../src/lib/makeup'
import { CITIES, currentPrayer, defaultsFor, markOf, nextPrayer, PRAYERS, prayerSettings, prayerTimes, saveSettings, setMark, statusOf, streak, tally, timeText, type Prayer } from '../src/lib/prayer'
import { getState, restore } from '../src/lib/store'

beforeEach(() => { restore([]) })
const inTashkent = () => saveSettings({ place: { city: 'tashkent' }, ...defaultsFor('UZ') })
/** A moment in Tashkent, which is five hours ahead of UTC. */
const at = (day: string, time: string) => new Date(`${day}T${time}:00+05:00`)
const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3))

test.each([
  ['2026-12-31', { fajr: '06:23', sunrise: '07:49', dhuhr: '12:26', asr: '15:23', maghrib: '17:07', isha: '18:29' }],
  ['2026-06-15', { fajr: '03:04', sunrise: '04:49', dhuhr: '12:24', asr: '17:39', maghrib: '20:02', isha: '21:44' }],
])('Tashkent on %s matches the published timetable to the minute or one off', (day, published) => {
  inTashkent()
  const times = prayerTimes(day)!
  for (const [name, time] of Object.entries(published))
    expect(Math.abs(minutes(timeText(times[name as Prayer])) - minutes(time)), `${name} ${timeText(times[name as Prayer])}`).toBeLessThanOrEqual(1)
})
test('every city has times all year, in order', () => {
  for (const city of Object.keys(CITIES)) {
    saveSettings({ place: { city }, ...defaultsFor(CITIES[city]![3]) })
    for (const day of ['2027-01-15', '2027-06-21', '2027-09-22']) {
      const t = prayerTimes(day)!
      const list = [t.fajr, t.sunrise, t.dhuhr, t.asr, t.maghrib, t.isha].map(Number)
      expect(list, `${city} ${day}`).toEqual([...list].sort((a, b) => a - b))
    }
  }
})
test('minutes for the mosque move one prayer only', () => {
  inTashkent()
  const before = prayerTimes('2026-12-31')!
  saveSettings({ adjust: { fajr: 7 } })
  const after = prayerTimes('2026-12-31')!
  expect(Number(after.fajr) - Number(before.fajr)).toBe(7 * 60_000)
  expect(after.isha).toEqual(before.isha)
})
test('without a place there are no times, but prayers can be marked', () => {
  expect(prayerTimes('2026-12-31')).toBeUndefined()
  expect(statusOf('2026-12-31', 'isha', new Date(2026, 11, 31, 9))).toBe('past')
  expect(statusOf('2027-01-01', 'fajr', new Date(2026, 11, 31, 9))).toBe('upcoming')
})
test('Asr defaults to Hanafi where that is the custom', () => {
  expect(defaultsFor('UZ')).toEqual({ method: 'uzbekistan', hanafi: true })
  expect(defaultsFor('TR')).toEqual({ method: 'turkey', hanafi: false })
  expect(defaultsFor('GB')).toEqual({ method: 'mwl', hanafi: false })
  inTashkent()
  const hanafi = prayerTimes('2026-12-31')!.asr
  saveSettings({ hanafi: false })
  expect(prayerTimes('2026-12-31')!.asr < hanafi).toBe(true)
})

test('knows the prayer now and the next one', () => {
  inTashkent()
  const now = (t: string) => { const c = currentPrayer(at('2026-12-31', t)); return c && [c.day, c.prayer] }
  const next = (t: string) => { const n = nextPrayer(at('2026-12-31', t))!; return [n.day, n.prayer] }
  expect(now('13:00')).toEqual(['2026-12-31', 'dhuhr'])
  expect(next('13:00')).toEqual(['2026-12-31', 'asr'])
  expect(now('09:00')).toBeUndefined()
  expect(next('09:00')).toEqual(['2026-12-31', 'dhuhr'])
  expect(now('23:00')).toEqual(['2026-12-31', 'isha'])
  expect(next('23:00')).toEqual(['2027-01-01', 'fajr'])
  expect(now('02:00')).toEqual(['2026-12-30', 'isha'])
})
test('Fajr ends at sunrise', () => {
  inTashkent()
  expect(statusOf('2026-12-31', 'fajr', at('2026-12-31', '06:00'))).toBe('upcoming')
  expect(statusOf('2026-12-31', 'fajr', at('2026-12-31', '07:00'))).toBe('current')
  expect(statusOf('2026-12-31', 'fajr', at('2026-12-31', '08:00'))).toBe('past')
})

test('a mark can be set, changed and cleared', () => {
  setMark('2026-12-31', 'fajr', 'late')
  expect(markOf('2026-12-31', 'fajr')).toBe('late')
  setMark('2026-12-31', 'fajr', 'ontime')
  expect(markOf('2026-12-31', 'fajr')).toBe('ontime')
  setMark('2026-12-31', 'fajr', undefined)
  expect(markOf('2026-12-31', 'fajr')).toBeUndefined()
  setMark('2026-12-31', 'fajr', 'missed')
  expect(markOf('2026-12-31', 'fajr')).toBe('missed')
})
test('each prayer is its own record, so two devices can mark the same day', () => {
  setMark('2026-12-31', 'fajr', 'ontime'); setMark('2026-12-31', 'dhuhr', 'ontime')
  expect(Object.values(getState().records).filter(r => r.type === 'prayer' && !r.deleted)).toHaveLength(2)
})
test('missed prayers are owed until made up, the oldest first', () => {
  setMark('2026-12-30', 'asr', 'missed'); setMark('2026-12-29', 'asr', 'missed'); setMark('2026-12-29', 'isha', 'late')
  expect(owed()).toEqual({ fajr: 0, dhuhr: 0, asr: 2, maghrib: 0, isha: 0 })
  const undo = makeUpOne('asr')
  expect(owed().asr).toBe(1)
  expect(markOf('2026-12-29', 'asr')).toBe('madeup')
  expect(markOf('2026-12-30', 'asr')).toBe('missed')
  undo()
  expect(owed().asr).toBe(2)
})
test('prayers from before the app are owed too, after the marked ones', () => {
  setEarlier('fajr', 2)
  setMark('2026-12-30', 'fajr', 'missed')
  expect(owed().fajr).toBe(3)
  makeUpOne('fajr')
  expect(markOf('2026-12-30', 'fajr')).toBe('madeup')
  const undo = makeUpOne('fajr')
  expect(owed().fajr).toBe(1)
  undo()
  expect(owed().fajr).toBe(2)
  setEarlier('fajr', -5)
  expect(owed().fajr).toBe(0)
  makeUpOne('fajr')
  expect(owed().fajr).toBe(0)
})
test('days in a row: an unfinished today does not break it, a missed prayer does', () => {
  const full = (day: string) => PRAYERS.forEach(p => setMark(day, p, 'ontime'))
  expect(streak('2026-12-31')).toBe(0)
  full('2026-12-28'); full('2026-12-29'); full('2026-12-30')
  setMark('2026-12-31', 'fajr', 'ontime')
  expect(streak('2026-12-31')).toBe(3)
  full('2026-12-31')
  expect(streak('2026-12-31')).toBe(4)
  setMark('2026-12-29', 'asr', 'missed')
  expect(streak('2026-12-31')).toBe(2)
})
test('a month\'s tally counts only what was marked', () => {
  setMark('2026-12-01', 'fajr', 'ontime'); setMark('2026-12-02', 'fajr', 'missed'); setMark('2026-12-03', 'fajr', 'late')
  setMark('2026-11-30', 'fajr', 'missed'); setMark('2026-12-02', 'isha', 'ontime')
  const t = tally('2026-12')
  expect(t.fajr).toEqual({ ontime: 1, missed: 1, marked: 3 })
  expect(t.isha).toEqual({ ontime: 1, missed: 0, marked: 1 })
})
test('a place found by the device uses the nearest country\'s method', async () => {
  const { placeFrom } = await import('../src/lib/prayer')
  const p = placeFrom(39.7701, 64.4286, 'Asia/Samarkand')
  expect(p.settings).toEqual({ place: { lat: 39.77, lng: 64.43, tz: 'Asia/Samarkand' }, method: 'uzbekistan', hanafi: true })
  saveSettings(p.settings)
  expect(prayerSettings().place).toEqual({ lat: 39.77, lng: 64.43, tz: 'Asia/Samarkand' })
})
