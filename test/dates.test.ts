import { expect, test } from 'vitest'
import { elapsed, keyOf, label, rangeOf, relative, reviewYear, shift } from '../src/lib/dates'

const nye = new Date(2026, 11, 31, 12), jan1 = new Date(2027, 0, 1, 9)

test('ISO weeks cross the year boundary', () => {
  expect(keyOf('week', nye)).toBe('2026-W53')
  expect(keyOf('week', jan1)).toBe('2026-W53')
  expect(keyOf('week', new Date(2027, 0, 4))).toBe('2027-W01')
  expect(shift('week', '2026-W53', 1)).toBe('2027-W01')
  expect(shift('week', '2027-W01', -1)).toBe('2026-W53')
  expect(label('week', '2026-W53')).toBe('28 Dec to 3 Jan')
})
test('every day of ten years falls inside its own week', () => {
  for (let i = 0; i < 3653; i++) {
    const d = new Date(2024, 0, 1 + i, 12)
    const [a, b] = rangeOf('week', keyOf('week', d))
    expect(a <= d && d < b).toBe(true)
  }
})
test('shift and keys', () => {
  expect(shift('day', '2026-12-31', 1)).toBe('2027-01-01')
  expect(shift('month', '2026-12', 1)).toBe('2027-01')
  expect(shift('month', '2027-01', -1)).toBe('2026-12')
  expect(shift('year', '2026', 1)).toBe('2027')
})
test('elapsed, relative, review year', () => {
  expect(elapsed('day', nye)).toBeCloseTo(0.5)
  expect(elapsed('year', nye)).toBeGreaterThan(0.99)
  expect(relative('day', '2027-01-01', nye)).toBe('Tomorrow')
  expect(relative('year', '2026', jan1)).toBe('Last year')
  expect([reviewYear(nye), reviewYear(jan1)]).toEqual([2026, 2026])
})
