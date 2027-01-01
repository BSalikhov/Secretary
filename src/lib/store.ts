import { computed, shallowRef } from 'vue'
import { AppError } from './i18n'

export interface Rec { id: string; type: string; updatedAt: number; deleted?: boolean; [k: string]: unknown }
type Map_ = Record<string, Rec>
interface State {
  records: Map_
  /** Ids changed here and not yet accepted by the server. */
  dirty: string[]
}

const KEY = 'secretary.data'
const state = shallowRef<State>(read())
export const records = computed(() => state.value.records)
export const saveFailed = shallowRef(false)
let onEdit = () => {}
export const setOnEdit = (f: () => void) => { onEdit = f }

function read(): State {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '')
    if (s && typeof s.records === 'object' && Array.isArray(s.dirty)) return s
  } catch { /* first visit */ }
  return { records: {}, dirty: [] }
}

function commit(next: State) {
  state.value = next
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
    saveFailed.value = false
  } catch { saveFailed.value = true }
}
globalThis.addEventListener?.('storage', e => {
  if ((e as StorageEvent).key === KEY) state.value = read()
})

export const getState = () => state.value
export const getRecord = (id: string) => state.value.records[id]
export const newId = () => crypto.randomUUID()
/** Names this device in records that only it writes. */
export function deviceId(): string {
  const key = 'secretary.device', id = localStorage.getItem(key) ?? newId().slice(0, 8)
  try { localStorage.setItem(key, id) } catch { /* Another name next time does no harm. */ }
  return id
}

/** Writes records as edits made on this device: stamped now, queued for sync. */
export function put(...recs: Array<Partial<Rec> & { id: string }>) {
  const records = { ...state.value.records }
  const dirty = new Set(state.value.dirty)
  for (const r of recs) {
    const old = records[r.id]
    // Writing to a removed record starts it afresh, or the new text would stay hidden.
    const base = old?.deleted && !('deleted' in r) ? undefined : old
    records[r.id] = { type: 'item', ...base, ...r, updatedAt: Math.max(Date.now(), (old?.updatedAt ?? 0) + 1) }
    dirty.add(r.id)
  }
  commit({ records, dirty: [...dirty] })
  onEdit()
}

/** Returns a function that puts the given records back as they are now. */
export function undoPoint(ids: string[]): () => void {
  const before = ids.map(id => state.value.records[id])
  return () => put(...before.map((r, i) => r ? { ...blank(r.id), ...r } : { id: ids[i]!, deleted: true }))
}
// Fields added since the undo point must go too, so they are set to undefined.
const blank = (id: string) => Object.fromEntries(Object.keys(state.value.records[id] ?? {}).map(k => [k, undefined]))

/** Takes records from the server. The newest edit wins. */
export function merge(incoming: Rec[]) {
  const records = { ...state.value.records }
  const dirty = new Set(state.value.dirty)
  let changed = false
  for (const r of incoming) {
    if (r.updatedAt <= (records[r.id]?.updatedAt ?? -1)) continue
    records[r.id] = r
    dirty.delete(r.id)
    changed = true
  }
  if (changed) commit({ records, dirty: [...dirty] })
}

/** Unqueues what was sent, except records edited again since. */
export function markSent(sent: Rec[]) {
  const done = new Set(sent.filter(r => state.value.records[r.id]?.updatedAt === r.updatedAt).map(r => r.id))
  commit({ ...state.value, dirty: state.value.dirty.filter(id => !done.has(id)) })
}
export const markAllDirty = () => commit({ ...state.value, dirty: Object.keys(state.value.records) })

/** Empties this device. Nothing is deleted on the server or on other devices. */
export const clearDevice = () => commit({ records: {}, dirty: [] })

export const exportBackup = () => JSON.stringify(
  { app: 'secretary', version: 1, savedAt: new Date().toISOString(), records: Object.values(state.value.records) }, null, 1)

export function parseBackup(text: string): Rec[] {
  let data: any
  try { data = JSON.parse(text) } catch { throw new AppError('notBackup') }
  if (data?.app !== 'secretary' || !Array.isArray(data.records)) throw new AppError('notBackup')
  if (!data.records.every(isRec)) throw new AppError('damaged')
  return data.records
}
export const isRec = (r: any): r is Rec =>
  !!r && typeof r.id === 'string' && !!r.id && typeof r.type === 'string' && Number.isFinite(r.updatedAt)

/** Makes the data equal to the backup, as an edit that syncs. Returns undo. */
export function restore(recs: Rec[]): () => void {
  const ids = [...new Set([...Object.keys(state.value.records), ...recs.map(r => r.id)])]
  const undo = undoPoint(ids)
  const keep = new Set(recs.map(r => r.id))
  put(
    ...ids.filter(id => !keep.has(id)).map(id => ({ id, deleted: true })),
    ...recs.map(r => ({ ...blank(r.id), ...r })),
  )
  return undo
}
