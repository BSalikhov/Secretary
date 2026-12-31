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

const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('en-GB', o)

export function label(h: Horizon, key: string): string {
  if (h === 'later') return 'The next 5 to 10 years'
  if (h === 'year') return key
  const [a, b] = rangeOf(h, key)
  if (h === 'day') return fmt(a, { weekday: 'long', day: 'numeric', month: 'long' })
  if (h === 'month') return fmt(a, { month: 'long', year: 'numeric' })
  const short = { day: 'numeric', month: 'short' } as const
  return `${fmt(a, short)} to ${fmt(addDays(b, -1), short)}`
}

export function relative(h: Horizon, key: string, now: Date): string {
  const cur = keyOf(h, now)
  if (h === 'later') return 'Later'
  const day = h === 'day'
  if (key === cur) return day ? 'Today' : `This ${h}`
  if (key === shift(h, cur, 1)) return day ? 'Tomorrow' : `Next ${h}`
  if (key === shift(h, cur, -1)) return day ? 'Yesterday' : `Last ${h}`
  return label(h, key)
}

/** The year to review: the current one in December, otherwise the last one. */
export const reviewYear = (now: Date) => now.getFullYear() - (now.getMonth() === 11 ? 0 : 1)

/** `relative`, for the middle of a sentence: "tomorrow", but "February 2027". */
export function inSentence(h: Horizon, key: string, now: Date): string {
  const r = relative(h, key, now)
  return h !== 'later' && r === label(h, key) ? r : r.toLowerCase()
}

export interface When { h: Horizon; period: string; id: string; name: string }

/** The periods people plan for most, nearest first. */
export function whenChoices(now: Date): When[] {
  const at = (h: Horizon, n: number, name?: string): When => {
    const period = shift(h, keyOf(h, now), n)
    return { h, period, id: `${h}/${period}`, name: name ?? period }
  }
  return [
    at('day', 0, 'Today'), at('day', 1, 'Tomorrow'), at('week', 0, 'This week'), at('week', 1, 'Next week'),
    at('month', 0, 'This month'), at('month', 1, 'Next month'), at('year', 0), at('year', 1), at('later', 0, '5 to 10 years'),
  ]
}
