// Books, where the person stopped in each, and the days with reading.
import { computed } from 'vue'
import { dayKey, dayNumber } from './dates'
import { placeOf, reorder } from './items'
import { getState, newId, put, records, undoPoint, type Rec } from './store'

/** Time is in minutes. */
export const UNITS = ['page', 'percent', 'minute'] as const
export type Unit = typeof UNITS[number]
export interface Book extends Rec {
  type: 'book'
  title: string
  author?: string
  unit: Unit
  /** May be unknown. For percent it is 100. */
  total?: number
  state: 'next' | 'reading' | 'aside' | 'finished'
  createdAt: number
  order?: number
  /** A day's target, in the book's unit. */
  target?: number
  /** Reading it again starts the next round. */
  round: number
  /** The place when this round began: a book can be added in the middle. */
  from?: number
  startedOn?: string
  /** When it was last started or taken up again. */
  openedOn?: string
  openedAt?: number
  /** The day each round ended. */
  finishes?: string[]
  /** What happens where the person stopped, and the place it was written for. */
  note?: string
  noteAt?: number
}
/** One for each book and day. */
interface Reading extends Rec { type: 'reading'; book: string; round: number; day: string; from: number; to: number; savedAt: number }
export interface BookNote extends Rec { type: 'bookNote'; book: string; text: string; quote: boolean; at?: number; createdAt: number }

const list = <T extends Rec>(type: T['type']) => computed(() => (Object.values(records.value) as T[]).filter(r => r.type === type && !r.deleted))
const allBooks = list<Book>('book'), allReadings = list<Reading>('reading'), allNotes = list<BookNote>('bookNote')
/** Every reading by book, oldest first. */
const byBook = computed(() => {
  const out = new Map<string, Reading[]>()
  for (const r of [...allReadings.value].sort((a, b) => a.round - b.round || (a.day < b.day ? -1 : 1))) out.set(r.book, [...out.get(r.book) ?? [], r])
  return out
})
const sorted = computed(() => [...allBooks.value].sort((a, b) => placeOf(a) - placeOf(b)))
export const books = () => sorted.value
export const bookOf = (id: string) => books().find(b => b.id === id)
/** Those of the current round. */
const readings = (b: Book) => (byBook.value.get(b.id) ?? []).filter(r => r.round === b.round)

export const placeIn = (b: Book): number => readings(b).at(-1)?.to ?? b.from ?? 0
export const lastRead = (b: Book): string | undefined => readings(b).at(-1)?.day
export const hasReadings = (b: Book) => byBook.value.has(b.id)
/** How much was read on a day. Undefined if nothing was saved; 0 is a saved day too. */
export function readOn(b: Book, day: string): number | undefined {
  const r = readings(b).find(x => x.day === day)
  return r && Math.max(0, r.to - r.from)
}

/** The server reads this record: a reminder is not sent on a day that has one. */
export const readDayId = (day: string) => `read:${day}`
export const didRead = (day: string) => { const r = records.value[readDayId(day)]; return !!r && !r.deleted }

/** Keeps the place. Returns undo. */
export function savePlace(b: Book, to: number, day: string, note?: string): () => void {
  const id = `reading:${b.id}:${b.round}:${day}`, old = getState().records[id]
  const from = old && !old.deleted ? old.from as number : placeIn(b)
  const undo = undoPoint(note ? [id, b.id] : [id])
  put({ id, type: 'reading', book: b.id, round: b.round, day, from, to, savedAt: Date.now() }, { id: readDayId(day), type: 'readDay', day },
    ...note ? [{ id: b.id, note, noteAt: to }] : [])
  return () => {
    undo()
    if (!allReadings.value.some(r => r.day === day)) put({ id: readDayId(day), deleted: true })
  }
}

/** The one read last, or started last. */
export function currentBook(): Book | undefined {
  const last = (b: Book): [string, number] => {
    const r = readings(b).at(-1), day = b.openedOn ?? ''
    return r && (r.day > day || (r.day === day && r.savedAt > (b.openedAt ?? 0))) ? [r.day, r.savedAt] : [day, b.openedAt ?? 0]
  }
  // Of two started at the same moment, the one added later.
  return books().filter(b => b.state === 'reading').reverse().map(b => ({ b, at: last(b) }))
    .sort((x, y) => x.at[0] === y.at[0] ? y.at[1] - x.at[1] : x.at[0] < y.at[0] ? 1 : -1)[0]?.b
}

const WINDOW = 14
/** The day the book ends at the pace of the last two weeks. Undefined if too little is known. */
export function finishDay(b: Book, today: string): string | undefined {
  const place = placeIn(b), all = readings(b)
  if (!b.total || place >= b.total || !all.length) return
  // Today counts once something is read: until then it is not over.
  const end = dayNumber(today) - (readOn(b, today) === undefined ? 1 : 0)
  const first = Math.min(dayNumber(all[0]!.day), dayNumber(b.startedOn ?? all[0]!.day))
  const start = Math.max(first, end - WINDOW + 1), recent = all.filter(r => dayNumber(r.day) >= start)
  if (recent.length < 3) return
  const pace = (place - recent[0]!.from) / (end - start + 1), days = Math.ceil((b.total - place) / pace)
  // Ten years is not a plan.
  return pace > 0 && days < 3650 ? dayKey(dayNumber(today) + days) : undefined
}

const open = (today: string) => ({ state: 'reading' as const, openedOn: today, openedAt: Date.now() })
export type NewBook = Pick<Book, 'title' | 'unit' | 'state'> & Partial<Pick<Book, 'author' | 'total' | 'target' | 'from'>>
export function addBook(b: NewBook, today: string): string {
  const id = newId()
  put({ createdAt: Date.now(), round: 1, ...b, ...b.state === 'reading' ? { ...open(today), startedOn: today } : {}, id, type: 'book' })
  return id
}
/** These change one book, and return undo. */
function change(b: Book, fields: Partial<Book>): () => void {
  const undo = undoPoint([b.id])
  put({ ...fields, id: b.id })
  return undo
}
export const editBook = change
export const startBook = (b: Book, today: string) => change(b, { ...open(today), startedOn: b.startedOn ?? today })
export const putAside = (b: Book) => change(b, { state: 'aside' })
export const finishBook = (b: Book, today: string) => change(b, { state: 'finished', finishes: [...b.finishes ?? [], today] })
export const readAgain = (b: Book, today: string) =>
  change(b, { ...open(today), startedOn: today, round: b.round + 1, from: undefined, note: undefined, noteAt: undefined })
export const removeBook = (b: Book) => change(b, { deleted: true })
export const finishedOn = (b: Book) => b.finishes?.at(-1)
export const reorderNext = reorder

/** What was read on a day. */
export const dayReadings = (day: string) => allReadings.value.filter(r => r.day === day).sort((a, b) => a.savedAt - b.savedAt)
  .flatMap(r => { const book = bookOf(r.book); return book ? [{ book, to: r.to, amount: Math.max(0, r.to - r.from) }] : [] })
export function yearTotals(year: string) {
  const inYear = (day: string) => day.startsWith(`${year}-`)
  // A correction is a step back, so it takes away what a mistake added.
  const pages = books().filter(b => b.unit === 'page').flatMap(b => byBook.value.get(b.id) ?? []).filter(r => inYear(r.day)).reduce((sum, r) => sum + r.to - r.from, 0)
  return { finished: books().flatMap(b => b.finishes ?? []).filter(inYear).length, pages: Math.max(0, pages) }
}

export const notesOf = (book: string) => allNotes.value.filter(n => n.book === book).sort((a, b) => b.createdAt - a.createdAt)
export function addNote(book: string, n: Pick<BookNote, 'text' | 'quote' | 'at'>): string {
  const id = newId()
  put({ ...n, id, type: 'bookNote', book, createdAt: Date.now() })
  return id
}
