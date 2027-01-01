import { beforeEach, expect, test } from 'vitest'
import { askedRamadan, earlierFasts, fastMark, fastsIn, fillRamadan, missedBetween, openFasts, owedFasts, ramadan, ramadanOf, recordedRamadans, saveMissed, setEarlierFasts, setFast, setRamadanDates } from '../src/lib/fasting'
import { FIRST_YEAR, RAMADANS } from '../src/lib/ramadans'
import { restore } from '../src/lib/store'

beforeEach(() => { restore([]) })
const TODAY = '2026-12-31'

test('the table is the Umm al-Qura calendar', () => {
  const hijri = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'UTC' })
  const at = (key: string, n: number) => {
    const p = Object.fromEntries(hijri.formatToParts(Date.parse(key) + n * 864e5).map(x => [x.type, x.value]))
    return `${p.year}-${p.month}-${p.day}`
  }
  RAMADANS.forEach((_, i) => {
    const year = FIRST_YEAR + i, { start, days } = ramadan(year)!
    expect([at(start, 0), at(start, days - 1), at(start, days)]).toEqual([`${year}-9-1`, `${year}-9-${days}`, `${year}-10-1`])
  })
})
test.each([
  // As announced in Saudi Arabia.
  [1441, '2020-04-24'], [1443, '2022-04-02'], [1444, '2023-03-23'], [1445, '2024-03-11'], [1446, '2025-03-01'], [1447, '2026-02-18'],
  // As expected by astronomers.
  [1448, '2027-02-08'],
])('Ramadan %i began on %s', (year, start) => { expect(ramadan(year)!.start).toBe(start) })

test('finds the Ramadan of a day, and the one to show today', () => {
  expect(ramadanOf('2026-02-18')!.year).toBe(1447)
  expect(ramadanOf('2026-03-19')!.year).toBe(1447)
  expect(ramadanOf('2026-03-20')).toBeUndefined()
  expect(askedRamadan('2026-03-01')!.year).toBe(1447)
  expect(askedRamadan('2026-03-20')!.year).toBe(1448)
  expect(askedRamadan('2099-01-01')).toBeUndefined()
})
test('the dates can be corrected, and put back', () => {
  setRamadanDates(1447, '2026-02-19', 29)
  expect(ramadan(1447)).toEqual({ year: 1447, start: '2026-02-19', end: '2026-03-19', days: 29 })
  expect(ramadanOf('2026-02-18')).toBeUndefined()
  setRamadanDates(1447, '2026-02-18', 30)
  expect(ramadan(1447)).toMatchObject({ start: '2026-02-18', days: 30 })
})
test('days missed in Ramadan are owed; left out and fasted ones are not', () => {
  setFast('2026-02-18', 'missed'); setFast('2026-02-19', 'fasted'); setFast('2026-02-20', 'out')
  expect(owedFasts()).toBe(1)
  expect(fastsIn(1447)).toEqual({ fasted: 1, missed: 1, out: 1, open: 27 })
  setFast('2026-02-18', undefined)
  expect([owedFasts(), fastMark('2026-02-18')]).toEqual([0, undefined])
})
test('a fast made up pays one back; a voluntary one does not', () => {
  setFast('2026-02-18', 'missed'); setFast('2026-02-19', 'missed')
  setFast('2026-05-04', 'makeup'); setFast('2026-05-05', 'extra')
  expect(owedFasts()).toBe(1)
})
test('a fast made up does not pay for a later miss', () => {
  setFast('2026-01-05', 'makeup'); setFast('2026-02-18', 'missed')
  expect(owedFasts()).toBe(1)
})
test('finds every Ramadan between two dates, and the days of it inside them', () => {
  const found = missedBetween('2024-03-20', '2026-02-20')
  expect(found.map(f => [f.ramadan.year, f.missed, f.max])).toEqual([[1445, 21, 30], [1446, 29, 29], [1447, 3, 3]])
  expect(missedBetween('2026-04-01', TODAY)).toEqual([])
  // Two in one year.
  expect(missedBetween('1997-01-01', '1997-12-31').map(f => f.ramadan.start)).toEqual(['1997-01-10', '1997-12-31'])
})
test('numbers are saved for each Ramadan, so adding it again changes nothing', () => {
  const undo = saveMissed(missedBetween('2025-01-01', TODAY))
  expect(owedFasts()).toBe(59)
  saveMissed(missedBetween('2025-01-01', TODAY))
  expect(owedFasts()).toBe(59)
  saveMissed([{ ...missedBetween('2025-01-01', TODAY)[0]!, missed: 4 }])
  expect(owedFasts()).toBe(34)
  undo()
  expect(owedFasts()).toBe(0)
})
test('two halves of a Ramadan add up', () => {
  saveMissed(missedBetween('2025-03-01', '2025-03-10'))
  expect(missedBetween('2025-03-11', '2025-12-31')[0]!.missed).toBe(29)
  saveMissed(missedBetween('2025-03-11', '2025-12-31'))
  expect(owedFasts()).toBe(29)
})
test('a number and marks in one Ramadan are not counted twice', () => {
  saveMissed([{ ...missedBetween('2026-01-01', TODAY)[0]!, missed: 5 }])
  setFast('2026-02-18', 'missed')
  expect(owedFasts()).toBe(5)
  // Marks say that no more than three days could be missed.
  for (let d = 1; d <= 27; d++) setFast(new Date(Date.UTC(2026, 1, 20 + d)).toISOString().slice(0, 10), 'fasted')
  expect(owedFasts()).toBe(3)
})
test('a number given during Ramadan covers the days so far; later misses add to it', () => {
  saveMissed(missedBetween('2026-02-18', '2026-02-20'))
  setFast('2026-02-19', 'missed'); setFast('2026-02-25', 'missed')
  expect(owedFasts()).toBe(4)
})
test('the calculator leaves out days marked as fasted', () => {
  setFast('2026-02-18', 'fasted'); setFast('2026-02-19', 'missed')
  expect(missedBetween('2026-02-01', TODAY)[0]).toMatchObject({ missed: 29, max: 29 })
})
test('fasts owed from before can be typed in, and replaced by the calculator', () => {
  setEarlierFasts(12); setFast('2026-05-04', 'makeup')
  expect(owedFasts()).toBe(11)
  const undo = saveMissed(missedBetween('2025-01-01', '2025-12-31'), true)
  expect([earlierFasts(), owedFasts()]).toEqual([0, 28])
  undo()
  expect(owedFasts()).toBe(11)
  setEarlierFasts(-3)
  expect(earlierFasts()).toBe(0)
})
test('the open days of a Ramadan can be filled as fasted, up to a day', () => {
  setFast('2026-02-18', 'missed')
  expect(openFasts(1447, '2026-02-20')).toEqual(['2026-02-19', '2026-02-20'])
  const undo = fillRamadan(1447, '2026-02-20')
  expect(fastsIn(1447)).toMatchObject({ fasted: 2, missed: 1 })
  undo()
  expect(fastsIn(1447)).toMatchObject({ fasted: 0, missed: 1 })
})
test('filling the rest keeps the number already given for that Ramadan', () => {
  saveMissed([{ ...missedBetween('2026-01-01', TODAY)[0]!, missed: 5 }])
  // Which five is not known, so there is nothing to fill.
  expect(openFasts(1447, TODAY)).toEqual([])
})
test('lists the Ramadans that have something, newest first', () => {
  setFast('2026-02-18', 'missed')
  saveMissed(missedBetween('2020-01-01', '2020-12-31'))
  expect(recordedRamadans().map(r => r.year)).toEqual([1447, 1441])
})
test('correcting the dates afterwards keeps a number given for the whole Ramadan', () => {
  saveMissed(missedBetween('2026-01-01', TODAY))
  setRamadanDates(1447, '2026-02-19', 30)
  expect([owedFasts(), openFasts(1447, TODAY)]).toEqual([30, []])
  setRamadanDates(1447, '2026-02-17', 30)
  saveMissed(missedBetween('2026-01-01', TODAY))
  setRamadanDates(1447, '2026-02-18', 30)
  expect(owedFasts()).toBe(30)
})
