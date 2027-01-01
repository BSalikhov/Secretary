import { placeIn, lastRead, readOn, type Book } from '../lib/books'
import { say } from '../lib/bookText'
import { keyOf, rangeOf, shift } from '../lib/dates'
import { t } from '../lib/i18n'
import { now } from './state'

export const todayKey = () => keyOf('day', now.value)
/** "Page 142 of 384", or "Page 142" while the length is unknown. */
export const placeText = (b: Book) => b.total ? say(t.value.books.where, b.unit, placeIn(b), b.total) : say(t.value.books.at, b.unit, placeIn(b))
export const amountText = (b: Book, n: number) => t.value.books.amount[b.unit](n)
/** The answer to "did I read today?" for one book. */
export function todayText(b: Book): string {
  const n = readOn(b, todayKey()), text = t.value.books
  if (n === undefined) return text.notYet
  if (!n) return text.readToday
  return b.target && n < b.target ? text.didTodayLeft(amountText(b, n), b.unit === 'percent' ? `${b.target - n}%` : String(b.target - n)) : text.didToday(amountText(b, n))
}
/** With the year, if it is another one. */
export function dateText(day: string): string {
  const d = rangeOf('day', day)[0], text = t.value.dayMonth(d)
  return d.getFullYear() === now.value.getFullYear() ? text : `${text} ${d.getFullYear()}`
}
export function lastReadText(b: Book): string {
  const day = lastRead(b), today = todayKey(), text = t.value.books
  // Its first place came from before the app.
  return !day ? b.from ? '' : text.notStarted : day === today ? text.readToday : day === shift('day', today, -1) ? text.readYesterday : text.readOn(dateText(day))
}
/** Only pages are called pages. */
export const updateText = (b: Book) => b.unit === 'page' ? t.value.books.update : t.value.books.updateTime
