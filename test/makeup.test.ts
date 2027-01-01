import { beforeEach, expect, test } from 'vitest'
import { checkDates } from '../src/lib/dates'
import { countPeriod, earlier, made, makeUpOne, owed, periods, removePeriod, savePeriod, setEarlier, suggestEnd, type Period } from '../src/lib/makeup'
import { markOf, PRAYERS, setMark } from '../src/lib/prayer'
import { getState, merge, restore } from '../src/lib/store'

beforeEach(() => { restore([]); localStorage.clear() })
const period = (from: string, to: string, more: Partial<Period> = {}): Period => ({ from, to, prayers: [...PRAYERS], share: 100, leaveOut: 0, ...more })
const five = (n: number) => ({ fajr: n, dhuhr: n, asr: n, maghrib: n, isha: n })

test('both dates count, for each of the five and in total', () => {
  expect(countPeriod(period('2026-01-01', '2026-01-31'))).toEqual({ days: 31, counts: five(31), total: 155, already: 0 })
  expect(countPeriod(period('2026-01-01', '2026-01-01')).total).toBe(5)
  // A leap year, and the change to summer time, which makes one day shorter.
  expect(countPeriod(period('2024-01-01', '2024-12-31')).counts.fajr).toBe(366)
})
test('very long periods are counted at once', () => {
  const start = performance.now()
  expect(countPeriod(period('1950-01-01', '2026-12-31')).days).toBe(28124)
  expect(performance.now() - start).toBeLessThan(100)
})
test('only the chosen prayers, a share of them, and without the days left out', () => {
  const c = countPeriod(period('2026-01-01', '2026-01-31', { prayers: ['fajr', 'isha'], share: 50, leaveOut: 7 }))
  expect(c.counts).toEqual({ fajr: 12, dhuhr: 0, asr: 0, maghrib: 0, isha: 12 })
  expect(c.total).toBe(24)
  expect(countPeriod(period('2026-01-01', '2026-01-05', { leaveOut: 9 })).total).toBe(0)
})
test('names what is wrong with the dates', () => {
  const today = '2026-12-31'
  expect(checkDates('2026-01-01', '2026-12-30', today)).toBeUndefined()
  expect(checkDates('', '2026-12-30', today)).toBe('incomplete')
  // A year half typed.
  expect(checkDates('0002-01-01', '2026-12-30', today)).toBe('incomplete')
  expect(checkDates('2026-05-02', '2026-05-01', today)).toBe('order')
  expect(checkDates('2026-01-01', '2026-12-31', today)).toBe('future')
  expect(checkDates('1919-12-31', '2026-01-01', today)).toBe('old')
})
test('a period adds to what is owed; undo takes it back', () => {
  setMark('2026-12-30', 'asr', 'missed'); setEarlier('asr', 2)
  const undo = savePeriod(period('2026-01-01', '2026-01-10'))
  expect(owed()).toEqual({ ...five(10), asr: 13 })
  expect(periods()).toMatchObject([{ from: '2026-01-01', to: '2026-01-10', counts: five(10), total: 50 }])
  undo()
  expect(owed()).toEqual({ ...five(0), asr: 3 })
  expect(periods()).toEqual([])
})
test('days marked in the app are not counted again, whatever the mark and whenever it is made', () => {
  setMark('2026-01-01', 'fajr', 'missed'); setMark('2026-01-02', 'fajr', 'ontime')
  const c = countPeriod(period('2026-01-01', '2026-01-10'))
  expect(c.counts).toEqual({ ...five(10), fajr: 8 })
  expect(c.already).toBe(2)
  savePeriod(period('2026-01-01', '2026-01-10'))
  expect(owed().fajr).toBe(9)
  setMark('2026-01-03', 'fajr', 'late')
  expect(owed().fajr).toBe(8)
})
test('the same and overlapping periods count once', () => {
  savePeriod(period('2026-01-01', '2026-01-10'))
  expect(countPeriod(period('2026-01-01', '2026-01-10'))).toMatchObject({ total: 0, already: 50 })
  savePeriod(period('2026-01-01', '2026-01-10'))
  savePeriod(period('2026-01-06', '2026-01-20'))
  expect(owed()).toEqual(five(20))
  // One that surrounds the others counts both its ends.
  savePeriod(period('2025-12-31', '2026-01-21'))
  expect(owed()).toEqual(five(22))
})
test('the same dates can be added again for other prayers', () => {
  savePeriod(period('2026-01-01', '2026-01-10', { prayers: ['fajr'] }))
  savePeriod(period('2026-01-01', '2026-01-10', { prayers: ['dhuhr', 'asr'], share: 50 }))
  expect(owed()).toEqual({ fajr: 10, dhuhr: 5, asr: 5, maghrib: 0, isha: 0 })
})
test('a period can be changed and removed', () => {
  savePeriod(period('2026-01-01', '2026-01-10'))
  savePeriod(period('2026-01-11', '2026-01-12'))
  const [first] = periods()
  // While it is being changed, it is not compared with itself.
  expect(countPeriod({ ...first!, to: '2026-01-05' }).total).toBe(25)
  savePeriod({ ...first!, to: '2026-01-05' })
  expect(owed()).toEqual(five(7))
  const undo = removePeriod(first!.id)
  expect(owed()).toEqual(five(2))
  undo()
  expect(owed()).toEqual(five(7))
})
test('the calculator can replace the numbers typed by hand, for its prayers', () => {
  setEarlier('fajr', 300); setEarlier('isha', 40)
  const undo = savePeriod(period('2026-01-01', '2026-01-10', { prayers: ['fajr'] }), true)
  expect([earlier('fajr'), earlier('isha')]).toEqual([0, 40])
  undo()
  expect([earlier('fajr'), owed().fajr]).toEqual([300, 300])
})
test('making up takes marks first, then typed numbers, then periods, and never goes below nothing', () => {
  setMark('2026-12-01', 'fajr', 'missed'); setEarlier('fajr', 1)
  savePeriod(period('2026-01-01', '2026-01-02'))
  makeUpOne('fajr'); expect(markOf('2026-12-01', 'fajr')).toBe('madeup')
  makeUpOne('fajr'); expect(earlier('fajr')).toBe(0)
  makeUpOne('fajr')
  const undo = makeUpOne('fajr')
  expect([owed().fajr, made().fajr]).toEqual([0, 2])
  undo()
  expect([owed().fajr, made().fajr]).toEqual([1, 1])
  makeUpOne('fajr'); makeUpOne('fajr')
  expect([owed().fajr, made().fajr]).toEqual([0, 2])
  // A later miss is still owed.
  setMark('2026-12-02', 'fajr', 'missed')
  expect(owed().fajr).toBe(1)
})
test('prayers made up on two devices at once both count', () => {
  savePeriod(period('2026-01-01', '2026-01-10'))
  const start = Object.values(getState().records)
  makeUpOne('fajr'); makeUpOne('fajr')
  const here = Object.values(getState().records).filter(r => r.type === 'prayerMadeUp')
  // The other device, offline, with the same start.
  restore(start); localStorage.removeItem('secretary.device')
  makeUpOne('fajr')
  merge(here.map(r => ({ ...r, updatedAt: Date.now() + 1000 })))
  expect(owed().fajr).toBe(7)
})
test('suggests the day before the first mark as the last day, or yesterday', () => {
  expect(suggestEnd('2026-12-31')).toBe('2026-12-30')
  setMark('2026-12-20', 'asr', 'ontime'); setMark('2026-12-08', 'fajr', 'missed')
  expect(suggestEnd('2026-12-31')).toBe('2026-12-07')
})
test('a damaged period counts as nothing', () => {
  merge([{ id: 'x', type: 'prayerPeriod', updatedAt: 1 }, { id: 'y', type: 'prayerPeriod', updatedAt: 1, from: '2026-02-01', to: '2026-01-01', prayers: ['fajr', 'noon'] }])
  expect(owed()).toEqual(five(0))
})
