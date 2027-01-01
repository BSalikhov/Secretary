// Prayers to make up: marks, numbers typed by hand, and periods counted from their dates.
import { dayKey, dayNumber, keyOf } from './dates'
import { PRAYERS, setMark, type Prayer } from './prayer'
import { deviceId, getState, newId, put, undoPoint, type Rec } from './store'

export type Counts = Record<Prayer, number>
const each = (f: (p: Prayer) => number) => Object.fromEntries(PRAYERS.map(p => [p, f(p)])) as Counts
const sum = (c: Counts) => PRAYERS.reduce((n, p) => n + c[p], 0)
const live = (type: string) => Object.values(getState().records).filter(r => r.type === type && !r.deleted)

const EARLIER = 'prayer:earlier'
/** Prayers missed before the app was used, as typed in. */
export function earlier(prayer: Prayer): number {
  const r = getState().records[EARLIER]
  return r && !r.deleted ? Number(r[prayer]) || 0 : 0
}
export const setEarlier = (prayer: Prayer, n: number) =>
  put({ id: EARLIER, type: 'prayerEarlier', [prayer]: Math.max(0, Math.trunc(n) || 0) })

/** A time in which prayers were skipped. Both dates count. */
export interface Period {
  id?: string
  from: string
  to: string
  prayers: Prayer[]
  /** Percent of these prayers that were skipped. */
  share: number
  /** Days that don't count, for any reason. */
  leaveOut: number
}
export interface PeriodCount {
  /** Length of the whole period. */
  days: number
  counts: Counts
  total: number
  /** Prayers of the period that are marked, or belong to an older period. */
  already: number
}
type Range = [first: number, last: number]
const sizeOf = (ranges: Range[]) => ranges.reduce((n, [a, b]) => n + b - a + 1, 0)
/** The parts of some ranges that lie outside another. */
const without = (ranges: Range[], [from, to]: Range) => ranges.flatMap(([a, b]): Range[] => {
  const parts: Range[] = [[a, Math.min(b, from - 1)], [Math.max(a, to + 1), b]]
  return to < a || from > b ? [[a, b]] : parts.filter(([x, y]) => x <= y)
})

function readPeriod(r: Rec): Period & { id: string; created: number } {
  return {
    id: r.id, from: String(r.from ?? ''), to: String(r.to ?? ''), created: Number(r.created) || 0,
    prayers: PRAYERS.filter(p => Array.isArray(r.prayers) && r.prayers.includes(p)),
    share: Number(r.share ?? 100), leaveOut: Number(r.leaveOut) || 0,
  }
}
/** Oldest first, in the same order on every device. */
const saved = () => live('prayerPeriod').map(readPeriod).filter(p => p.from && p.from <= p.to)
  .sort((a, b) => a.created - b.created || (a.id < b.id ? -1 : 1))

/** Counts periods in order. A prayer on a day counts once: marks come first, then the oldest period. */
function countAll(list: Period[]): PeriodCount[] {
  const marked = Object.fromEntries(PRAYERS.map(p => [p, []])) as unknown as Record<Prayer, number[]>
  for (const r of live('prayer')) marked[r.prayer as Prayer]?.push(dayNumber(r.day as string))
  const counted = Object.fromEntries(PRAYERS.map(p => [p, []])) as unknown as Record<Prayer, Range[]>
  return list.map((period) => {
    const range: Range = [dayNumber(period.from), dayNumber(period.to)], days = sizeOf([range])
    let already = 0
    const counts = each((p) => {
      if (!period.prayers.includes(p)) return 0
      const fresh = counted[p].reduce(without, [range])
      counted[p].push(range)
      const open = sizeOf(fresh) - marked[p].filter(d => fresh.some(([a, b]) => a <= d && d <= b)).length
      already += days - open
      return Math.round(Math.max(0, open - period.leaveOut) * period.share / 100)
    })
    return { days, counts, total: sum(counts), already }
  })
}
export const periods = () => {
  const list = saved(), counts = countAll(list)
  return list.map((p, i) => ({ ...p, ...counts[i]! }))
}
/** What a period would add. One with an id is compared only with the others. */
export function countPeriod(period: Period): PeriodCount {
  const list: Period[] = saved(), at = list.findIndex(p => p.id === period.id)
  if (at < 0) return countAll([...list, period]).at(-1)!
  return countAll(list.with(at, period))[at]!
}
/** Adds a period, or changes one that has an id. Returns undo. */
export function savePeriod({ id = `prayer:period:${newId()}`, from, to, prayers, share, leaveOut }: Period, replaceTyped = false): () => void {
  const undo = undoPoint([id, EARLIER])
  // Always later than the others, even within one millisecond.
  const created = getState().records[id]?.created ?? Math.max(Date.now(), ...saved().map(p => p.created + 1))
  put({ id, type: 'prayerPeriod', from, to, prayers: [...prayers], share, leaveOut, created })
  if (replaceTyped) for (const p of prayers) if (earlier(p)) setEarlier(p, 0)
  return undo
}
export function removePeriod(id: string): () => void {
  const undo = undoPoint([id])
  put({ id, deleted: true })
  return undo
}
/** The day before the first mark in the app, so that the two don't overlap. */
export function suggestEnd(today: string): string {
  const first = live('prayer').reduce((min, r) => (r.day as string) < min ? r.day as string : min, today)
  return dayKey(dayNumber(first) - 1)
}

const missedDays = (prayer: Prayer): string[] => live('prayer')
  .filter(r => r.prayer === prayer && r.mark === 'missed').map(r => r.day as string).sort()
/** Prayers of the periods that were made up. Each device counts its own, so that they add up. */
export const made = (): Counts => {
  const all = live('prayerMadeUp')
  return each(p => all.reduce((n, r) => n + (Number(r[p]) || 0), 0))
}
const fromPeriods = (): Counts => {
  const list = periods(), done = made()
  return each(p => Math.max(0, list.reduce((n, x) => n + x.counts[p], 0) - done[p]))
}
export function owed(): Counts {
  const rest = fromPeriods()
  return each(p => missedDays(p).length + earlier(p) + rest[p])
}

/** Returns undo. */
export function makeUpOne(prayer: Prayer): () => void {
  const [oldest] = missedDays(prayer), counter = `prayer:madeup:${keyOf('day', new Date())}:${deviceId()}`
  const undo = undoPoint([oldest ? `prayer:${oldest}:${prayer}` : earlier(prayer) ? EARLIER : counter])
  if (oldest) setMark(oldest, prayer, 'madeup')
  else if (earlier(prayer)) setEarlier(prayer, earlier(prayer) - 1)
  else if (fromPeriods()[prayer]) put({ id: counter, type: 'prayerMadeUp', [prayer]: (Number(getState().records[counter]?.[prayer]) || 0) + 1 })
  else return () => {}
  return undo
}
