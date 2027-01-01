// Where the person is in the Quran, what they have read, saved verses, and a plan to finish. The text itself is in quranTexts.ts.
// A verse is its place in the whole, from 1 to 6236.
import { dayNumber } from './dates'
import { COUNTS, NAMES, pageOf, pageRange, PAGES, partOf, partRange, PARTS, UZ_CYRILLIC, VERSES, verseAt } from './quranMap'
import { getRecord, put, records, undoPoint, type Rec } from './store'

export type By = 'surah' | 'part'
interface Read extends Rec { type: 'quranRead'; round: number; day: string; to: number }
interface Plan extends Rec { type: 'quranPlan'; start: string; finish: string; /** The day it was made, and what had been read by then. */ day: string; from: number; round: number }

const PLACE = 'quran:place', ROUND = 'quran:round', PLAN = 'quran:plan'
const live = <T extends Rec>(id: string) => { const r = records.value[id]; return r && !r.deleted ? r as T : undefined }
/** Does it as an edit, and returns its undo. */
function change(r: Partial<Rec> & { id: string }) {
  const undo = undoPoint([r.id])
  put(r)
  return undo
}

/** The verse at the top of the screen when they last read. It saves itself. */
export function place(): { at: number; by: By } | undefined {
  const r = live(PLACE)
  return r ? { at: r.at as number, by: r.by as By } : undefined
}
export function savePlace(at: number, by: By) {
  const old = getRecord(PLACE)
  if (old && !old.deleted && old.at === at && old.by === by) return
  put({ id: PLACE, type: 'quranPlace', at, by })
}

/** Which time they read it through. */
export const round = () => live<Rec & { round: number }>(ROUND)?.round ?? 1
const reads = () => (Object.values(records.value) as Read[]).filter(r => r.type === 'quranRead' && !r.deleted && r.round === round())
/** What they had read by the evening of the last day before `day`, or until now. */
function readBefore(day = '9999') {
  const last = reads().filter(r => r.day < day).sort((a, b) => a.day < b.day ? 1 : -1)[0]
  return last?.to ?? 0
}
/** The last verse they said they have read. Opening another surah doesn't move it. */
export const readUpTo = () => readBefore()
export const readTo = (to: number, day: string) => change({ id: `quran:read:${round()}:${day}`, type: 'quranRead', round: round(), day, to })
export const startAgain = () => change({ id: ROUND, type: 'quranRound', round: round() + 1 })
/** How much of a part is read, 0 to 1. */
export function partShare(part: number) {
  const [from, to] = partRange(part)
  return Math.min(1, Math.max(0, (readUpTo() - from + 1) / (to - from + 1)))
}

const savedId = (at: number) => `quran:verse:${at}`
export const isSaved = (at: number) => !!live(savedId(at))
export const toggleSaved = (at: number) => change(isSaved(at) ? { id: savedId(at), deleted: true } : { id: savedId(at), type: 'quranVerse', at })
export const savedVerses = () => Object.values(records.value).filter(r => r.type === 'quranVerse' && !r.deleted).map(r => r.at as number).sort((a, b) => a - b)

export const plan = () => live<Plan>(PLAN)
export const setPlan = (start: string, finish: string, today: string) =>
  change({ id: PLAN, type: 'quranPlan', start, finish, day: today, from: readUpTo(), round: round() })
export const removePlan = () => change({ id: PLAN, deleted: true })

export type Today = { state: 'finished' | 'before' | 'over' } | {
  state: 'reading'
  from: number; to: number
  /** How much that is: whole parts, or pages when a part a day is more than needed. The other is 0. */
  parts: number; pages: number
  /** Days left, with today. */
  days: number
  done: boolean
}
// Counted to their last verse.
const partsIn = (read: number) => read >= VERSES ? PARTS.length : partOf(read + 1) - 1
const pagesIn = (read: number) => read >= VERSES ? PAGES.length : pageOf(read + 1) - 1
/** How much a day it takes to finish. A plan may end a day early, so that it stays at whole parts. */
export function amount(read: number, days: number): { parts: number; pages: number } {
  const parts = PARTS.length - partsIn(read)
  return parts >= days - 1 ? { parts: Math.ceil(parts / days), pages: 0 } : { parts: 0, pages: Math.ceil((PAGES.length - pagesIn(read)) / days) }
}
/** What the plan asks for today: all that was left this morning, shared among the days that remain. */
export function todaysPart(today: string): Today | undefined {
  const p = plan()
  if (!p) return undefined
  if (readUpTo() >= VERSES) return { state: 'finished' }
  if (today < p.start) return { state: 'before' }
  if (today > p.finish) return { state: 'over' }
  const read = p.day === today && p.round === round() ? p.from : readBefore(today), days = dayNumber(p.finish) - dayNumber(today) + 1
  const { parts, pages } = amount(read, days)
  const to = parts ? partRange(partsIn(read) + parts)[1] : pageRange(pagesIn(read) + pages)[1]
  return { state: 'reading', from: read + 1, to, parts, pages, days, done: readUpTo() >= to }
}

/** The same key for the many ways to spell a name: "Ash-Shu‘arā’", "Shuara", "Şuʼaro". */
const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, '').replace(/[\u0622\u0623\u0625\u0671]/g, 'ا')
  .replaceAll('ş', 's').replaceAll('қ', 'к').replaceAll('ғ', 'г').replaceAll('ҳ', 'х').replaceAll('ў', 'о')
  .replace(/[^\p{L}\d]/gu, '').replace(/sh|ch|kh|gh|dh|th/g, m => ({ sh: 's', ch: 'c', kh: 'h', gh: 'g', dh: 'd', th: 't' })[m]!)
  .replaceAll('q', 'k').replaceAll('x', 'h').replaceAll('w', 'v').replaceAll('o', 'a').replaceAll('о', 'а').replace(/(.)\1/gu, '$1')
const keys = COUNTS.map((_, i) => [NAMES.ar, NAMES.en, NAMES.ru, NAMES.uz, UZ_CYRILLIC].map(names => fold(names[i]!)))

/** Numbers of the surahs that a search finds. A number finds that surah alone. */
export function findSurahs(q: string): number[] {
  const all = COUNTS.map((_, i) => i + 1), key = fold(q)
  if (!q.trim()) return all
  if (/^\d+$/.test(q.trim())) return all.filter(n => n === Number(q))
  return key ? all.filter(n => keys[n - 1]!.some(k => k.includes(key))) : []
}
/** "2:255" is a verse. */
export function findVerse(q: string): number | undefined {
  const m = /^\s*(\d{1,3})\s*[:., ]\s*(\d{1,3})\s*$/.exec(q), surah = Number(m?.[1]), number = Number(m?.[2])
  return m && number >= 1 && number <= (COUNTS[surah - 1] ?? 0) ? verseAt(surah, number) : undefined
}
