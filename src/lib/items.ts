import { HORIZONS, keyOf, type Horizon } from './dates'
import { getState, newId, put, undoPoint, type Rec } from './store'

/** Saved by these keys. Their names are in the texts. */
export const AREAS = ['faith', 'health', 'family', 'learning', 'work', 'money', 'business'] as const
export type Area = typeof AREAS[number]

export interface Item extends Rec {
  type: 'item'
  title: string
  horizon: Horizon
  period: string
  state: 'open' | 'done' | 'dropped' | 'carried'
  createdAt: number
  /** Its place among others, set by sorting by hand. Until then, `createdAt` is its place. */
  order?: number
  doneOn?: string
  area?: Area
  parentId?: string
  /** The description. */
  note?: string
  by?: string
  /** How much is done, 0 to 99. Kept while the item is done, so that unticking returns to it. */
  percent?: number
}
export type Records = Record<string, Rec>

/** Anything that can be sorted by hand. */
type Sortable = Pick<Item, 'id' | 'order' | 'createdAt'>
export const placeOf = (i: Sortable) => i.order ?? i.createdAt

export const items = (r: Records): Item[] =>
  (Object.values(r) as Item[]).filter(x => x.type === 'item' && !x.deleted).sort((a, b) => placeOf(a) - placeOf(b))

/** A period's items. The current period also shows what earlier ones left open. */
export function visible(all: Item[], h: Horizon, period: string, now: Date): Item[] {
  const current = keyOf(h, now)
  return all.filter(i => i.horizon === h && (
    i.period === period
    || (period === current && i.period < current && (i.state === 'open'
      || (i.state === 'done' && !!i.doneOn && keyOf(h, parseDay(i.doneOn)) === current)))
  ))
}
const parseDay = (k: string) => new Date(Number(k.slice(0, 4)), Number(k.slice(5, 7)) - 1, Number(k.slice(8)))

export function addItem(f: Partial<Item> & { title: string; horizon: Horizon; period: string }): string {
  const id = newId()
  put({ state: 'open', createdAt: Date.now(), ...f, id, type: 'item' })
  return id
}

export const setState = (i: Item, state: Item['state'], now = new Date()) =>
  put({ id: i.id, state, doneOn: state === 'done' ? keyOf('day', now) : undefined })

/** Plans an item for another period. A goal it no longer fits under is dropped. */
export function reschedule(i: Item, horizon: Horizon, period: string) {
  const fits = possibleParents(items(getState().records), horizon).some(p => p.id === i.parentId)
  put({ id: i.id, horizon, period, parentId: horizon === i.horizon || fits ? i.parentId : undefined, by: horizon === 'later' ? i.by : undefined })
}

/** Moves one item of a list to another place in it. */
export function reorder(list: Sortable[], from: number, to: number) {
  const next = [...list]
  const [item] = next.splice(from, 1)
  if (!item || from === to) return
  next.splice(to, 0, item)
  const before = next[to - 1], after = next[to + 1]
  const a = before ? placeOf(before) : -Infinity, b = after ? placeOf(after) : Infinity
  const order = !before ? b - 1000 : !after ? a + 1 : (a + b) / 2
  if (a < order && order < b) return put({ id: item.id, order })
  // No number fits between its neighbours: number the whole list again.
  const first = Math.min(...list.map(placeOf))
  put(...next.map((i, n) => ({ id: i.id, order: first - next.length + n })))
}

/** Copies a year's goal into a later year, keeping the old one as history. Open steps follow it. */
export function carry(i: Item, period: string): () => void {
  const steps = items(getState().records).filter(c => c.parentId === i.id && c.state === 'open')
  const undoOld = undoPoint([i.id, ...steps.map(s => s.id)])
  const id = addItem({ title: i.title, horizon: i.horizon, period, area: i.area, note: i.note, percent: i.percent, parentId: i.parentId })
  put({ id: i.id, state: 'carried' }, ...steps.map(s => ({ id: s.id, parentId: id })))
  return () => { undoOld(); put({ id, deleted: true }) }
}

/** Goals an item of this horizon can serve: open ones at any bigger horizon. */
export const possibleParents = (all: Item[], h: Horizon) =>
  all.filter(i => i.state === 'open' && HORIZONS.indexOf(i.horizon) > HORIZONS.indexOf(h))

/** A step always has a shorter horizon than its goal, which also rules out loops. */
const stepsOf = (all: Item[], goal: Item) => all.filter(i => i.parentId === goal.id
  && i.state !== 'dropped' && i.state !== 'carried' && HORIZONS.indexOf(i.horizon) < HORIZONS.indexOf(goal.horizon))

export function progress(all: Item[], goal: Item) {
  const steps = stepsOf(all, goal)
  return { done: steps.filter(s => s.state === 'done').length, total: steps.length }
}

/** How much of an item is done, 0 to 100. A goal with steps gets it from them. */
export function percentOf(all: Item[], i: Item): number {
  if (i.state === 'done') return 100
  const steps = stepsOf(all, i)
  return steps.length ? average(all, steps) : i.percent ?? 0
}
/** Rounded down, so that 100% means everything. */
export const average = (all: Item[], list: Item[]): number =>
  list.length ? Math.floor(list.reduce((sum, i) => sum + percentOf(all, i), 0) / list.length) : 0

export function setProgress(i: Item, percent: number, now = new Date()) {
  if (percent >= 100) setState(i, 'done', now)
  else put({ id: i.id, percent: percent || undefined, state: 'open', doneOn: undefined })
}

export function noteText(id: string): string {
  const r = getState().records[id]
  return r && !r.deleted ? (r.text as string | undefined) ?? '' : ''
}
export const setNote = (id: string, text: string) => put({ id, type: 'note', text })
