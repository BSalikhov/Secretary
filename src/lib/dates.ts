import { t } from './i18n'

export type Horizon = 'day' | 'week' | 'month' | 'year' | 'later'
export const HORIZONS: Horizon[] = ['day', 'week', 'month', 'year', 'later']

const pad = (n: number) => String(n).padStart(2, '0')
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n)

function isoWeek(d: Date): string {
  // The ISO year and week are those of the week's Thursday.
  const thursday = addDays(d, 3 - ((d.getDay() + 6) % 7))
  const y = thursday.getFullYear()
  const days = Math.round((Date.UTC(y, thursday.getMonth(), thursday.getDate()) - Date.UTC(y, 0, 1)) / 864e5)
  return `${y}-W${pad(Math.floor(days / 7) + 1)}`
}

/** Keys of one horizon sort as strings: 2026-12-31, 2026-W53, 2026-12, 2026. */
export function keyOf(h: Horizon, d: Date): string {
  const y = d.getFullYear()
  if (h === 'day') return `${y}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
  if (h === 'week') return isoWeek(d)
  if (h === 'month') return `${y}-${pad(d.getMonth() + 1)}`
  return h === 'year' ? String(y) : 'later'
}

/** First day of the period, and first day after it. */
export function rangeOf(h: Horizon, key: string): [Date, Date] {
  const y = Number(key.slice(0, 4))
  if (h === 'day') {
    const start = new Date(y, Number(key.slice(5, 7)) - 1, Number(key.slice(8)))
    return [start, addDays(start, 1)]
  }
  if (h === 'week') {
    const jan4 = new Date(y, 0, 4)
    const start = addDays(jan4, -((jan4.getDay() + 6) % 7) + (Number(key.slice(6)) - 1) * 7)
    return [start, addDays(start, 7)]
  }
  if (h === 'month') {
    const m = Number(key.slice(5)) - 1
    return [new Date(y, m, 1), new Date(y, m + 1, 1)]
  }
  if (h === 'year') return [new Date(y, 0, 1), new Date(y + 1, 0, 1)]
  throw new Error('"later" has no range')
}

export function shift(h: Horizon, key: string, n: number): string {
  if (h === 'later') return key
  const [s] = rangeOf(h, key)
  const y = s.getFullYear(), m = s.getMonth()
  if (h === 'day') return keyOf(h, addDays(s, n))
  if (h === 'week') return keyOf(h, addDays(s, n * 7))
  if (h === 'month') return keyOf(h, new Date(y, m + n, 1))
  return String(y + n)
}

/** Share of the period that has passed, 0 to 1. */
export function elapsed(h: Horizon, now: Date): number {
  const [a, b] = rangeOf(h, keyOf(h, now))
  return (now.getTime() - a.getTime()) / (b.getTime() - a.getTime())
}

/** A period, as the texts need it. */
export interface Span {
  h: Horizon
  key: string
  /** -1, 0 or 1 for the period before, now and after. */
  near?: -1 | 0 | 1
  /** First and last day. "Later" has none, so both are today. */
  start: Date
  last: Date
}
export function spanOf(h: Horizon, key: string, now: Date): Span {
  if (h === 'later') return { h, key, start: now, last: now }
  const [start, end] = rangeOf(h, key), cur = keyOf(h, now)
  return { h, key, near: ([-1, 0, 1] as const).find(n => shift(h, cur, n) === key), start, last: addDays(end, -1) }
}

export const label = (h: Horizon, key: string): string => t.value.label(spanOf(h, key, new Date()))
export const relative = (h: Horizon, key: string, now: Date): string => t.value.name(spanOf(h, key, now))

/** The year to review: the current one in December, otherwise the last one. */
export const reviewYear = (now: Date) => now.getFullYear() - (now.getMonth() === 11 ? 0 : 1)

export interface When { h: Horizon; period: string; id: string; name: string }

/** The periods people plan for most, nearest first. */
export function whenChoices(now: Date): When[] {
  const at = (h: Horizon, n: number): When => {
    const period = shift(h, keyOf(h, now), n)
    return { h, period, id: `${h}/${period}`, name: h === 'year' ? period : h === 'later' ? t.value.years5to10 : relative(h, period, now) }
  }
  return [
    at('day', 0), at('day', 1), at('week', 0), at('week', 1),
    at('month', 0), at('month', 1), at('year', 0), at('year', 1), at('later', 0),
  ]
}

/** Days since 1970, for arithmetic that summer time can't disturb. */
export const dayNumber = (key: string) => Date.parse(`${key}T00:00Z`) / 864e5
export const dayKey = (n: number) => new Date(n * 864e5).toISOString().slice(0, 10)

/** Calculators accept no earlier day. */
export const OLDEST = '1920-01-01'
export type DateProblem = 'incomplete' | 'old' | 'order' | 'future'
/** What is wrong with two dates, both of which count. Today is not over, so it can't be counted yet. */
export function checkDates(from: string, to: string, today: string): DateProblem | undefined {
  // While a year is being typed, the field gives years such as 0002.
  if ([from, to].some(d => !/^[1-9]\d{3}-\d\d-\d\d$/.test(d))) return 'incomplete'
  if (from < OLDEST || to < OLDEST) return 'old'
  if (from >= today || to >= today) return 'future'
  return from > to ? 'order' : undefined
}
