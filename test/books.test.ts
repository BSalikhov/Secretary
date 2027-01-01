import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { addBook, addNote, books, currentBook, dayReadings, didRead, finishBook, finishDay, finishedOn, notesOf, placeIn, putAside, readAgain, readOn, reorderNext, savePlace, startBook, yearTotals, type Book } from '../src/lib/books'
import { getRecord, getState, put, restore } from '../src/lib/store'

// Every save is a second later than the one before.
let clock = 0
beforeEach(() => { restore([]); clock = Date.UTC(2027, 0, 1); vi.useFakeTimers({ toFake: ['Date'], now: clock }) })
afterEach(() => vi.useRealTimers())
const later = () => vi.setSystemTime(clock += 1000)
const get = (id: string) => books().find(b => b.id === id)!
const add = (o: Partial<Book> = {}) => addBook({ title: 'A', unit: 'page', total: 300, state: 'reading', ...o }, '2027-01-01')
const save = (id: string, to: number, day: string, note?: string) => { later(); return savePlace(get(id), to, day, note) }

test('a title is enough', () => {
  const id = addBook({ title: 'A', unit: 'page', state: 'next' }, '2027-01-01')
  expect(get(id)).toMatchObject({ type: 'book', title: 'A', state: 'next', round: 1 })
  expect(placeIn(get(id))).toBe(0)
})
test('saving a page keeps the place, and counts the pages of that day', () => {
  const id = add()
  save(id, 20, '2027-01-01'); save(id, 35, '2027-01-02'); save(id, 50, '2027-01-02')
  expect(placeIn(get(id))).toBe(50)
  expect([readOn(get(id), '2027-01-01'), readOn(get(id), '2027-01-02'), readOn(get(id), '2027-01-03')]).toEqual([20, 30, undefined])
  expect([didRead('2027-01-02'), didRead('2027-01-03')]).toEqual([true, false])
})
test('pages read before the book was added are not counted', () => {
  const id = add({ from: 142 })
  expect(placeIn(get(id))).toBe(142)
  save(id, 158, '2027-01-01')
  expect(readOn(get(id), '2027-01-01')).toBe(16)
})
test('undo takes back the page, and the day if nothing else was read on it', () => {
  const a = add(), b = add({ title: 'B' })
  const undoA = save(a, 20, '2027-01-01'), undoB = save(b, 5, '2027-01-01')
  undoB()
  expect([placeIn(get(b)), didRead('2027-01-01')]).toEqual([0, true])
  undoA()
  expect([placeIn(get(a)), didRead('2027-01-01')]).toEqual([0, false])
  save(a, 12, '2027-01-01')
  expect(readOn(get(a), '2027-01-01')).toBe(12)
})
test('undoing two books in the order they were read leaves no day behind', () => {
  const a = add(), b = add({ title: 'B' })
  const undoA = save(a, 20, '2027-01-01'), undoB = save(b, 5, '2027-01-01')
  undoA()
  expect(didRead('2027-01-01')).toBe(true)
  undoB()
  expect(didRead('2027-01-01')).toBe(false)
})
test('a mistake corrected the next day gives no negative day, and the right total', () => {
  const id = add()
  save(id, 258, '2027-01-01'); save(id, 158, '2027-01-02')
  expect([placeIn(get(id)), readOn(get(id), '2027-01-02')]).toEqual([158, 0])
  expect(yearTotals('2027').pages).toBe(158)
})
test('a note says which page it is about', () => {
  const id = add()
  save(id, 20, '2027-01-01', 'The letter arrives')
  save(id, 30, '2027-01-02')
  expect(get(id)).toMatchObject({ note: 'The letter arrives', noteAt: 20 })
})
test('the current book is the one read last, or started last', () => {
  const a = add(), b = add({ title: 'B' }), c = addBook({ title: 'C', unit: 'page', state: 'next' }, '2027-01-01')
  save(b, 5, '2027-01-02'); save(a, 5, '2027-01-03')
  expect(currentBook()!.id).toBe(a)
  save(b, 9, '2027-01-03')
  expect(currentBook()!.id).toBe(b)
  later(); startBook(get(c), '2027-01-03')
  expect(currentBook()!.id).toBe(c)
  putAside(get(c))
  expect(currentBook()!.id).toBe(b)
})
test('the order survives a restored backup, where all records get a new time', () => {
  const a = add(), b = add({ title: 'B' })
  save(a, 5, '2027-01-05'); save(b, 5, '2027-01-02')
  restore(Object.values(getState().records))
  expect(currentBook()!.id).toBe(a)
})
test('the finish date comes from the real pace, empty days included', () => {
  const id = add()
  save(id, 20, '2027-01-01'); save(id, 40, '2027-01-03')
  expect(finishDay(get(id), '2027-01-04')).toBeUndefined() // Two days say too little.
  save(id, 60, '2027-01-06')
  // 60 pages in 6 days: 240 more take 24 days.
  expect(finishDay(get(id), '2027-01-06')).toBe('2027-01-30')
  // A day that is not over yet does not slow the pace.
  expect(finishDay(get(id), '2027-01-07')).toBe('2027-01-31')
  expect(finishDay(get(id), '2027-02-10')).toBeUndefined()
})
test('no finish date without a total, or at the end', () => {
  const id = add({ total: undefined })
  for (const d of [1, 2, 3]) save(id, d * 100, `2027-01-0${d}`)
  expect(finishDay(get(id), '2027-01-03')).toBeUndefined()
  put({ id, total: 300 })
  expect(finishDay(get(id), '2027-01-03')).toBeUndefined()
})
test('the pace of a long book uses the last 14 days', () => {
  const id = add({ total: 1000 })
  save(id, 500, '2027-01-01')
  for (const d of [18, 19, 20]) save(id, 500 + (d - 17) * 14, `2027-01-${d}`)
  // 42 pages in 14 days: 458 more take 153 days.
  expect(finishDay(get(id), '2027-01-20')).toBe('2027-06-22')
})
test('a book read again starts over and keeps its history', () => {
  const id = add()
  save(id, 300, '2027-01-02', 'The end'); finishBook(get(id), '2027-01-02')
  expect([get(id).state, finishedOn(get(id))]).toEqual(['finished', '2027-01-02'])
  const undo = readAgain(get(id), '2027-01-03')
  expect([get(id).state, placeIn(get(id)), get(id).note]).toEqual(['reading', 0, undefined])
  save(id, 30, '2027-01-03')
  expect(dayReadings('2027-01-02')).toMatchObject([{ to: 300, amount: 300 }])
  finishBook(get(id), '2027-02-01')
  expect(yearTotals('2027')).toEqual({ finished: 2, pages: 330 })
  undo()
  expect(get(id)).toMatchObject({ state: 'finished', round: 1 })
})
test('totals count pages only from books in pages, and only of that year', () => {
  const a = add(), b = add({ title: 'B', unit: 'percent', total: 100 })
  save(a, 10, '2026-12-31'); save(a, 30, '2027-01-01'); save(b, 50, '2027-01-01')
  expect(yearTotals('2027').pages).toBe(20)
})
test('a day lists what was read, without removed books', () => {
  const a = add(), b = add({ title: 'B' })
  save(a, 10, '2027-01-01'); save(b, 20, '2027-01-01')
  put({ id: b, deleted: true })
  expect(dayReadings('2027-01-01').map(r => [r.book.title, r.amount, r.to])).toEqual([['A', 10, 10]])
  expect(books()).toHaveLength(1)
})
test('books to read next are sorted by hand', () => {
  const ids = ['a', 'b', 'c'].map(title => addBook({ title, unit: 'page', state: 'next' }, '2027-01-01'))
  ids.forEach((id, n) => put({ id, createdAt: n }))
  const next = () => books().filter(b => b.state === 'next')
  reorderNext(next(), 2, 0)
  expect(next().map(b => b.title)).toEqual(['c', 'a', 'b'])
  reorderNext(next(), 0, 1)
  expect(next().map(b => b.title)).toEqual(['a', 'c', 'b'])
})
test('notes belong to a book, newest first', () => {
  const id = add()
  put({ id: addNote(id, { text: 'one', quote: false, at: 5 }), createdAt: 1 }); addNote(id, { text: 'two', quote: true }); addNote('other', { text: 'x', quote: false })
  expect(notesOf(id).map(n => n.text)).toEqual(['two', 'one'])
  expect(getRecord(notesOf(id)[1]!.id)).toMatchObject({ type: 'bookNote', book: id, at: 5 })
})
