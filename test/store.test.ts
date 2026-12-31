import { beforeEach, expect, test } from 'vitest'
import { addItem, carry, items, progress, setState, visible, type Item } from '../src/lib/items'
import { exportBackup, getRecord, getState, markSent, merge, parseBackup, put, restore, undoPoint } from '../src/lib/store'

const nye = new Date(2026, 11, 31, 12), jan1 = new Date(2027, 0, 1, 9)
const all = () => items(getState().records)
const get = (id: string) => getRecord(id) as Item
beforeEach(() => { restore([]); })

test('unfinished work follows into the current period and stays there once done', () => {
  const id = addItem({ title: 'Call bank', horizon: 'day', period: '2026-12-31' })
  const titles = (p: string, now: Date) => visible(all(), 'day', p, now).map(i => i.title)
  expect(titles('2027-01-01', jan1)).toEqual(['Call bank'])
  expect(titles('2027-01-02', jan1)).toEqual([])
  setState(get(id), 'done', jan1)
  expect(titles('2027-01-01', jan1)).toEqual(['Call bank'])
  expect(titles('2027-01-02', new Date(2027, 0, 2))).toEqual([])
})
test('future plans do not show early', () => {
  addItem({ title: 'x', horizon: 'year', period: '2027' })
  expect(visible(all(), 'year', '2026', nye)).toEqual([])
})
test('carry keeps history, moves open steps, and can be undone', () => {
  const goal = addItem({ title: 'Learn SQL', horizon: 'year', period: '2026', area: 'learning' })
  const step = addItem({ title: 'Joins', horizon: 'month', period: '2026-12', parentId: goal })
  const undo = carry(get(goal), '2027')
  const next = all().find(i => i.period === '2027')!
  expect(get(goal).state).toBe('carried')
  expect(next).toMatchObject({ title: 'Learn SQL', state: 'open', area: 'learning' })
  expect(progress(all(), next.id)).toEqual({ done: 0, total: 1 })
  undo()
  expect(get(goal).state).toBe('open')
  expect(get(step).parentId).toBe(goal)
  expect(all().filter(i => i.period === '2027')).toEqual([])
})
test('undo removes fields that were added since', () => {
  const id = addItem({ title: 'a', horizon: 'day', period: '2026-12-31' })
  const undo = undoPoint([id])
  put({ id, note: 'later' })
  undo()
  expect(get(id).note).toBeUndefined()
})
test('an older remote edit loses, a newer one wins', () => {
  const id = addItem({ title: 'mine', horizon: 'day', period: '2026-12-31' })
  const r = get(id)
  merge([{ ...r, title: 'old', updatedAt: r.updatedAt - 1 }])
  expect(get(id).title).toBe('mine')
  merge([{ ...r, title: 'new', updatedAt: r.updatedAt + 1 }])
  expect(get(id).title).toBe('new')
  expect(getState().dirty).not.toContain(id)
})
test('an edit made during a sync stays queued', () => {
  const id = addItem({ title: 'a', horizon: 'day', period: '2026-12-31' })
  const sent = get(id)
  put({ id, title: 'b' })
  markSent([sent])
  expect(getState().dirty).toContain(id)
  markSent([get(id)])
  expect(getState().dirty).not.toContain(id)
})
test('backup round trip: restore removes newer items and undo brings them back', () => {
  addItem({ title: 'kept', horizon: 'year', period: '2027' })
  const file = exportBackup()
  addItem({ title: 'after backup', horizon: 'year', period: '2027' })
  const undo = restore(parseBackup(file))
  expect(all().map(i => i.title)).toEqual(['kept'])
  undo()
  expect(all().map(i => i.title).sort()).toEqual(['after backup', 'kept'])
})
test('foreign and damaged files are refused', () => {
  for (const bad of ['', 'null', '[]', '{"records":[]}']) expect(() => parseBackup(bad)).toThrow('not a Secretary backup')
  expect(() => parseBackup('{"app":"secretary","records":[{"id":1}]}')).toThrow('damaged')
})
test('writing to a record that was removed starts it afresh', () => {
  put({ id: 'intention:2027', type: 'note', text: 'old', extra: 1 })
  restore([])
  put({ id: 'intention:2027', type: 'note', text: 'new' })
  expect(getRecord('intention:2027')).toMatchObject({ text: 'new' })
  expect(getRecord('intention:2027')).not.toHaveProperty('deleted')
  expect(getRecord('intention:2027')).not.toHaveProperty('extra')
})
