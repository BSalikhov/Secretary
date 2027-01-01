import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { amount, findSurahs, findVerse, isSaved, partShare, place, plan, readTo, readUpTo, removePlan, round, savedVerses, savePlace, setPlan, startAgain, todaysPart, toggleSaved } from '../src/lib/quran'
import { partRange, pageRange, VERSES, verseAt } from '../src/lib/quranMap'
import { getState, restore } from '../src/lib/store'

let clock = 0
beforeEach(() => { restore([]); clock = Date.UTC(2027, 0, 1); vi.useFakeTimers({ toFake: ['Date'], now: clock }) })
afterEach(() => vi.useRealTimers())
const read = (at: number, day: string) => { vi.setSystemTime(clock += 1000); return readTo(at, day) }
const end = (part: number) => partRange(part)[1]

test('the place is kept, with the way it was opened', () => {
  expect(place()).toBeUndefined()
  savePlace(verseAt(2, 142), 'part')
  expect(place()).toEqual({ at: verseAt(2, 142), by: 'part' })
  savePlace(verseAt(36, 5), 'surah')
  expect(place()).toEqual({ at: verseAt(36, 5), by: 'surah' })
})
test('the same place is not saved again, so it does not sync for nothing', () => {
  savePlace(10, 'surah')
  const before = getState()
  savePlace(10, 'surah')
  expect(getState()).toBe(before)
})
test('opening another surah does not move what has been read', () => {
  read(verseAt(2, 100), '2027-01-01')
  savePlace(verseAt(36, 1), 'surah')
  expect(readUpTo()).toBe(verseAt(2, 100))
})
test('reading further replaces the same day, and undo takes it back', () => {
  read(10, '2027-01-01'); read(20, '2027-01-02')
  const undo = read(30, '2027-01-02')
  expect(readUpTo()).toBe(30)
  undo()
  expect(readUpTo()).toBe(20)
  read(15, '2027-01-03')
  expect(readUpTo()).toBe(15)
})
test('each part knows how much of it is read', () => {
  expect(partShare(1)).toBe(0)
  read(end(2) + 1, '2027-01-01')
  expect([partShare(1), partShare(2), partShare(4)]).toEqual([1, 1, 0])
  expect(partShare(3)).toBeCloseTo(1 / 126)
})
test('starting again keeps the first reading, and can be undone', () => {
  read(VERSES, '2027-01-01')
  const undo = startAgain()
  expect([round(), readUpTo()]).toEqual([2, 0])
  read(7, '2027-01-02')
  expect(readUpTo()).toBe(7)
  undo()
  expect([round(), readUpTo()]).toEqual([1, VERSES])
})
test('verses are saved and removed, in the order of the Quran', () => {
  toggleSaved(262); toggleSaved(5)
  const undo = toggleSaved(300)
  expect(savedVerses()).toEqual([5, 262, 300])
  undo()
  toggleSaved(5)
  expect([savedVerses(), isSaved(262), isSaved(5)]).toEqual([[262], true, false])
  toggleSaved(5)
  expect(isSaved(5)).toBe(true)
})

test('one part a day when there are as many days as parts', () => {
  setPlan('2027-02-08', '2027-03-09', '2027-01-01') // 30 days
  expect(todaysPart('2027-02-07')).toMatchObject({ state: 'before' })
  expect(todaysPart('2027-02-08')).toEqual({ state: 'reading', from: 1, to: end(1), parts: 1, pages: 0, days: 30, done: false })
  read(end(1), '2027-02-08')
  // Today's amount does not run away while it is being read.
  expect(todaysPart('2027-02-08')).toMatchObject({ to: end(1), done: true })
  expect(todaysPart('2027-02-09')).toMatchObject({ from: end(1) + 1, to: end(2), parts: 1, done: false })
})
test('skipped days are spread over those that remain, and nothing is called missed', () => {
  setPlan('2027-02-08', '2027-03-09', '2027-01-01')
  read(end(1), '2027-02-08')
  expect(todaysPart('2027-02-11')).toMatchObject({ from: end(1) + 1, to: end(3), parts: 2, days: 27 })
  read(end(3), '2027-02-11'); read(end(5), '2027-02-12')
  expect(todaysPart('2027-02-13')).toMatchObject({ to: end(6), parts: 1, days: 25 })
})
test('a Ramadan of 29 days ends in time', () => {
  setPlan('2027-02-08', '2027-03-08', '2027-01-01')
  let day = Date.UTC(2027, 1, 8)
  for (let n = 0; n < 29; n++, day += 864e5) {
    const key = new Date(day).toISOString().slice(0, 10), today = todaysPart(key)
    read((today as { to: number }).to, key)
  }
  expect(readUpTo()).toBe(VERSES)
  expect(todaysPart('2027-03-08')).toMatchObject({ state: 'finished' })
})
test('one day more than the parts left is still a part a day', () => {
  setPlan('2027-01-01', '2027-01-30', '2027-01-01')
  read(end(1) + 5, '2027-01-01')
  for (const [day, part] of [['2027-01-02', 2], ['2027-01-03', 3]] as const) {
    expect(todaysPart(day)).toMatchObject({ parts: 1, to: end(part) })
    read(end(part), day)
  }
})
test('a plan begun after the first part, for 30 days, is a part a day', () => {
  read(end(1) + 1, '2027-01-01')
  setPlan('2027-01-01', '2027-01-30', '2027-01-01')
  expect(todaysPart('2027-01-01')).toMatchObject({ parts: 1, to: end(2) })
  expect([amount(end(1), 30), amount(0, 60)]).toEqual([{ parts: 1, pages: 0 }, { parts: 0, pages: 11 }])
})
test('with more days than parts it counts pages, and still ends in time', () => {
  setPlan('2027-01-01', '2027-04-10', '2027-01-01') // 100 days
  expect(todaysPart('2027-01-01')).toMatchObject({ from: 1, to: pageRange(7)[1], parts: 0, pages: 7, days: 100 })
  let day = Date.UTC(2027, 0, 1)
  for (let n = 0; n < 100 && readUpTo() < VERSES; n++, day += 864e5) {
    const key = new Date(day).toISOString().slice(0, 10), today = todaysPart(key) as { from: number; to: number }
    expect(today.to).toBeGreaterThanOrEqual(today.from)
    read(today.to, key)
  }
  expect(readUpTo()).toBe(VERSES)
})
test('a plan made in the middle starts from what has been read, even today', () => {
  read(end(10), '2027-01-01')
  setPlan('2027-01-01', '2027-01-20', '2027-01-01')
  expect(todaysPart('2027-01-01')).toMatchObject({ from: end(10) + 1, to: end(11), parts: 1, done: false })
})
test('starting again today restarts today\'s amount', () => {
  setPlan('2027-01-01', '2027-01-30', '2027-01-01')
  read(end(5), '2027-01-03')
  startAgain()
  expect(todaysPart('2027-01-04')).toMatchObject({ from: 1 })
})
test('a plan whose last day has passed says so, and can be removed and brought back', () => {
  setPlan('2027-01-01', '2027-01-10', '2027-01-01')
  expect(todaysPart('2027-01-11')).toMatchObject({ state: 'over' })
  const undo = removePlan()
  expect([plan(), todaysPart('2027-01-05')]).toEqual([undefined, undefined])
  undo()
  expect(plan()).toMatchObject({ start: '2027-01-01', finish: '2027-01-10' })
})

test('surahs are found by number and by name, in any language or alphabet', () => {
  for (const q of ['36', 'yasin', 'Ya-Sin', 'Yosin', 'ёсин', 'Йа. Син', 'يس']) expect(findSurahs(q), q).toContain(36)
  for (const q of ['baqara', 'бақара', 'бакара', 'Корова', 'البقرة', 'al-Baqarah']) expect(findSurahs(q), q).toContain(2)
  for (const q of ["Shuʼaro", "Shu'aro", 'şuaro', 'shuara']) expect(findSurahs(q), q).toContain(26)
  expect(findSurahs('36')).toEqual([36])
  expect(findSurahs('')).toHaveLength(114)
  expect(findSurahs('zzz')).toEqual([])
})
test('a verse is found by its numbers', () => {
  expect([findVerse('2:255'), findVerse('2 255'), findVerse('2.255')]).toEqual([262, 262, 262])
  expect([findVerse('2:287'), findVerse('115:1'), findVerse('2'), findVerse('0:0')]).toEqual([undefined, undefined, undefined, undefined])
})
