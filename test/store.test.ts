import { beforeEach, expect, test } from 'vitest'
import { addItem, average, carry, items, percentOf, progress, reorder, setProgress, setState, visible, type Item } from '../src/lib/items'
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
  expect(progress(all(), next as Item)).toEqual({ done: 0, total: 1 })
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
test('100% is done, and unticking brings the earlier percentage back', () => {
  const id = addItem({ title: 'a', horizon: 'day', period: '2026-12-31' })
  const pct = () => percentOf(all(), get(id))
  expect(pct()).toBe(0)
  setProgress(get(id), 40, nye)
  expect([pct(), get(id).state]).toEqual([40, 'open'])
  setProgress(get(id), 100, nye)
  expect(get(id)).toMatchObject({ state: 'done', doneOn: '2026-12-31' })
  expect(pct()).toBe(100)
  setState(get(id), 'open')
  expect(pct()).toBe(40)
  setProgress(get(id), 100, nye)
  setProgress(get(id), 70, nye)
  expect(get(id).state).toBe('open')
  expect(get(id).doneOn).toBeUndefined()
})
test('a goal\'s percentage comes from its steps, however deep', () => {
  const year = addItem({ title: 'y', horizon: 'year', period: '2027', percent: 90 })
  const month = addItem({ title: 'm', horizon: 'month', period: '2027-01', parentId: year })
  addItem({ title: 'd', horizon: 'day', period: '2027-01-01', parentId: month, percent: 50 })
  addItem({ title: 'm2', horizon: 'month', period: '2027-02', parentId: year, state: 'done' })
  addItem({ title: 'gone', horizon: 'month', period: '2027-02', parentId: year, state: 'dropped' })
  expect(percentOf(all(), get(year))).toBe(75)
})
test('an average only reads 100% when everything is done', () => {
  const of = (...p: number[]) => {
    const ids = p.map(percent => addItem({ title: 'x', horizon: 'day', period: '2026-12-31', percent }))
    return average(all(), ids.map(get))
  }
  expect(of(...Array(199).fill(100), 95)).toBe(99)
})
test('damaged links between items cannot loop forever', () => {
  put({ id: 'p', title: 'p', horizon: 'year', period: '2027', state: 'open', createdAt: 1, parentId: 'q' },
    { id: 'q', title: 'q', horizon: 'year', period: '2027', state: 'open', createdAt: 2, parentId: 'p' })
  expect(percentOf(all(), get('p'))).toBe(0)
})
test('carrying a goal keeps its percentage', () => {
  const id = addItem({ title: 'Learn', horizon: 'year', period: '2026', percent: 30 })
  carry(get(id), '2027')
  expect(all().find(i => i.period === '2027')!.percent).toBe(30)
})

test('an item can be put anywhere in its list, and stays there', () => {
  restore([])
  const list = () => items(getState().records)
  const names = () => list().map(i => i.title).join('')
  for (const [n, title] of ['a', 'b', 'c', 'd'].entries()) {
    put({ id: title, type: 'item', title, createdAt: 1000 + n, horizon: 'day', period: '2026-12-31', state: 'open' })
  }
  reorder(list(), 3, 0)
  expect(names()).toBe('dabc')
  reorder(list(), 0, 2)
  expect(names()).toBe('abdc')
  reorder(list(), 1, 3)
  expect(names()).toBe('adcb')
  addItem({ title: 'new', horizon: 'day', period: '2026-12-31' })
  expect(names()).toBe('adcbnew')
})
test('only the moved item is written, so other devices keep their own edits', () => {
  restore([])
  for (const [n, id] of ['a', 'b', 'c'].entries()) put({ id, type: 'item', title: id, createdAt: 1000 * n })
  const before = getState().records
  reorder(items(before), 2, 1)
  expect(Object.keys(before).filter(id => getState().records[id] !== before[id])).toEqual(['c'])
})
test('order survives any number of moves into the same gap', () => {
  restore([])
  for (const id of ['a', 'b', 'c']) put({ id, type: 'item', title: id, createdAt: Date.now() })
  for (let i = 0; i < 200; i++) {
    const l = items(getState().records)
    reorder(l, 2, 1)
    expect(items(getState().records).map(x => x.id)).toEqual([l[0]!.id, l[2]!.id, l[1]!.id])
  }
})
