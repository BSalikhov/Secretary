import { HORIZONS, keyOf, type Horizon } from './dates'
import { getState, newId, put, undoPoint, type Rec } from './store'

export const AREAS = {
  faith: 'Faith', health: 'Health', family: 'Family', learning: 'Learning',
  work: 'Work', money: 'Money', business: 'Business',
} as const
export type Area = keyof typeof AREAS

export interface Item extends Rec {
  type: 'item'
  title: string
  horizon: Horizon
  period: string
  state: 'open' | 'done' | 'dropped' | 'carried'
  createdAt: number
  doneOn?: string
  area?: Area
  parentId?: string
  note?: string
  by?: string
}
export type Records = Record<string, Rec>

export const items = (r: Records): Item[] =>
  (Object.values(r) as Item[]).filter(x => x.type === 'item' && !x.deleted).sort((a, b) => a.createdAt - b.createdAt)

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

/** Copies a year's goal into a later year, keeping the old one as history. Open steps follow it. */
export function carry(i: Item, period: string): () => void {
  const steps = items(getState().records).filter(c => c.parentId === i.id && c.state === 'open')
  const undoOld = undoPoint([i.id, ...steps.map(s => s.id)])
  const id = addItem({ title: i.title, horizon: i.horizon, period, area: i.area, note: i.note, parentId: i.parentId })
  put({ id: i.id, state: 'carried' }, ...steps.map(s => ({ id: s.id, parentId: id })))
  return () => { undoOld(); put({ id, deleted: true }) }
}

/** Goals an item of this horizon can serve: open ones at any bigger horizon. */
export const possibleParents = (all: Item[], h: Horizon) =>
  all.filter(i => i.state === 'open' && HORIZONS.indexOf(i.horizon) > HORIZONS.indexOf(h))

export const progress = (all: Item[], id: string) => {
  const steps = all.filter(i => i.parentId === id && i.state !== 'dropped' && i.state !== 'carried')
  return { done: steps.filter(s => s.state === 'done').length, total: steps.length }
}

export function noteText(id: string): string {
  const r = getState().records[id]
  return r && !r.deleted ? (r.text as string | undefined) ?? '' : ''
}
export const setNote = (id: string, text: string) => put({ id, type: 'note', text })
