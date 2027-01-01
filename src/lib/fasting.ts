// Ramadans, a mark for each day, and the fasts to make up.
import { dayKey, dayNumber } from './dates'
import { FIRST_YEAR, RAMADANS } from './ramadans'
import { getState, put, undoPoint } from './store'

/** In Ramadan: fasted, missed (to make up) or left out (does not count). On other days: made up or voluntary. */
export type FastMark = 'fasted' | 'missed' | 'out' | 'makeup' | 'extra'
export interface Ramadan {
  /** Hijri. */
  year: number
  start: string
  /** The last day. */
  end: string
  days: number
}
const plus = (day: string, n: number) => dayKey(dayNumber(day) + n)
const record = (id: string) => { const r = getState().records[id]; return r && !r.deleted ? r : undefined }

/** As calculated, without corrections. */
export function calculated(year: number): Ramadan | undefined {
  const text = RAMADANS[year - FIRST_YEAR]
  if (!text) return
  const start = text.slice(0, 10), days = text.endsWith('+') ? 30 : 29
  return { year, start, end: plus(start, days - 1), days }
}
export function ramadan(year: number): Ramadan | undefined {
  const own = record(`fast:dates:${year}`), base = calculated(year)
  if (!own || !base) return base
  const start = own.start as string, days = Number(own.days)
  return { year, start, end: plus(start, days - 1), days }
}
/** Countries differ by a day or so. */
export const setRamadanDates = (year: number, start: string, days: number) => put({ id: `fast:dates:${year}`, type: 'fastDates', start, days })

const all = () => RAMADANS.map((_, i) => ramadan(FIRST_YEAR + i)!)
export const ramadanOf = (day: string) => all().find(r => r.start <= day && day <= r.end)
/** The Ramadan that is on, or the next one. */
export const askedRamadan = (today: string) => all().find(r => r.end >= today)

export const fastId = (day: string) => `fast:${day}`
export const fastMark = (day: string) => record(fastId(day))?.mark as FastMark | undefined
export const setFast = (day: string, mark: FastMark | undefined) =>
  put(mark ? { id: fastId(day), type: 'fast', day, mark } : { id: fastId(day), type: 'fast', deleted: true })

const daysOf = (r: Ramadan, to = r.end) => Array.from({ length: Math.max(0, Math.min(dayNumber(to), dayNumber(r.end)) - dayNumber(r.start) + 1) }, (_, i) => plus(r.start, i))
/** For a number that covers all of a Ramadan, even if its dates are corrected later. */
const WHOLE = '9999-12-31'
/** The number given for a whole Ramadan, and the last day it covers. */
function given(year: number): { missed: number; to: string } | undefined {
  const r = record(`fast:missed:${year}`)
  return r && { missed: Number(r.missed) || 0, to: String(r.to) }
}
const kept = (day: string) => ['fasted', 'out'].includes(fastMark(day) ?? '')
function missedIn(r: Ramadan): number {
  const g = given(r.year), days = daysOf(r), missed = days.filter(d => fastMark(d) === 'missed')
  if (!g) return missed.length
  // The number is a total: marks inside it don't add to it, but can show that it is too high.
  const inside = missed.filter(d => d <= g.to).length, most = days.filter(d => d <= g.to && !kept(d)).length
  return Math.max(inside, Math.min(g.missed, most)) + missed.length - inside
}
/** Days with no answer yet, up to the given one. */
export function openFasts(year: number, to: string): string[] {
  const r = ramadan(year), g = given(year)
  return r ? daysOf(r, to).filter(d => !fastMark(d) && !(g && d <= g.to)) : []
}
export function fastsIn(year: number) {
  const r = ramadan(year), marks = r ? daysOf(r).map(fastMark) : []
  const count = (m: FastMark) => marks.filter(x => x === m).length
  return { fasted: count('fasted'), missed: r ? missedIn(r) : 0, out: count('out'), open: r ? openFasts(year, r.end).length : 0 }
}
/** Marks the open days as fasted. Returns undo. */
export function fillRamadan(year: number, to: string): () => void {
  const days = openFasts(year, to), undo = undoPoint(days.map(fastId))
  put(...days.map(day => ({ id: fastId(day), type: 'fast', day, mark: 'fasted', deleted: undefined })))
  return undo
}

export interface MissedFasts {
  ramadan: Ramadan
  missed: number
  /** The most it can be. */
  max: number
  /** The last day the number covers, or a day far ahead for all of them. */
  to: string
  /** A number was already saved for this Ramadan. */
  saved: boolean
}
/** Each Ramadan between two days, as if every day of it between them was missed, except those marked otherwise. */
export function missedBetween(from: string, to: string): MissedFasts[] {
  return all().filter(r => r.start <= to && r.end >= from).map((r) => {
    const g = given(r.year), upTo = [to, g?.to ?? to].reduce((a, b) => a > b ? a : b), last = upTo < r.end ? upTo : WHOLE
    const added = daysOf(r, last).filter(d => d >= from && d <= to && !fastMark(d) && !(g && d <= g.to)).length
    return { ramadan: r, missed: missedIn(r) + added, max: daysOf(r, last).filter(d => !kept(d)).length, to: last, saved: !!g }
  })
}
const EARLIER = 'fast:earlier'
/** Saves the numbers, one record for each Ramadan. Returns undo. */
export function saveMissed(list: MissedFasts[], replaceTyped = false): () => void {
  const id = (m: MissedFasts) => `fast:missed:${m.ramadan.year}`
  const undo = undoPoint([...list.map(id), EARLIER])
  put(...list.map(m => ({ id: id(m), type: 'fastMissed', year: m.ramadan.year, missed: m.missed, to: m.to, deleted: undefined })))
  if (replaceTyped && earlierFasts()) setEarlierFasts(0)
  return undo
}
/** Fasts owed from before the app, as typed in. */
export const earlierFasts = () => Number(record(EARLIER)?.missed) || 0
export const setEarlierFasts = (n: number) => put({ id: EARLIER, type: 'fastEarlier', missed: Math.max(0, Math.trunc(n) || 0) })

/** A fast made up pays only for what was missed before it. */
export function owedFasts(): number {
  const events = all().map(r => ({ day: r.start, n: missedIn(r) })).filter(e => e.n)
  for (const r of Object.values(getState().records)) if (r.type === 'fast' && !r.deleted && r.mark === 'makeup') events.push({ day: r.day as string, n: -1 })
  return events.sort((a, b) => a.day < b.day ? -1 : 1).reduce((left, e) => Math.max(0, left + e.n), earlierFasts())
}
/** Those with a mark or a number, newest first. */
export const recordedRamadans = () => all().filter(r => given(r.year) || daysOf(r).some(fastMark)).reverse()
