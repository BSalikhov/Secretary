import { shallowRef } from 'vue'
import { getState, markAllDirty, markSent, merge, setOnEdit, type Rec } from './store'

interface Conf { key: string; seq: number; lastAt: number }
export interface SyncStatus { on: boolean; busy: boolean; error?: string; lastAt: number }

const KEY = 'secretary.sync'
const BATCH = 100
const empty: Conf = { key: '', seq: 0, lastAt: 0 }
const read = (): Conf => { try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { return empty } }
let conf = read()
export const syncStatus = shallowRef<SyncStatus>({ on: !!conf.key, busy: false, lastAt: conf.lastAt })
const setStatus = (s: Partial<SyncStatus>) => { syncStatus.value = { ...syncStatus.value, ...s } }
const save = (c: Partial<Conf>) => { conf = { ...conf, ...c }; localStorage.setItem(KEY, JSON.stringify(conf)) }

async function api(path: string, body?: unknown, key = conf.key): Promise<any> {
  let res: Response
  try {
    res = await fetch(path, {
      method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined,
      headers: { authorization: `Bearer ${encodeURIComponent(key)}`, 'content-type': 'application/json' },
    })
  } catch { throw new Offline('No connection. Changes are saved here and will sync later.') }
  if (res.status === 401) throw new Error('The server refused this sync key. Check it and connect again.')
  if (res.status === 503) throw new Error('The server has no SYNC_KEY yet. Set one, then connect again.')
  if (!res.ok || !res.headers.get('content-type')?.includes('json')) throw new Error(`The server did not answer properly (${res.status}). Changes are saved here.`)
  return res.json()
}

class Offline extends Error {}
let retry: ReturnType<typeof setTimeout> | undefined
let wait = 5000

let running: Promise<void> | undefined
let again = false

export function syncNow(): Promise<void> {
  if (!conf.key) return Promise.resolve()
  if (running) { again = true; return running }
  clearTimeout(retry)
  setStatus({ busy: true })
  running = run()
    .then(() => { save({ lastAt: Date.now() }); setStatus({ error: undefined, lastAt: conf.lastAt }); wait = 5000 })
    .catch((e: Error) => {
      setStatus({ error: e.message })
      if (!(e instanceof Offline)) return
      retry = setTimeout(syncNow, wait)
      wait = Math.min(wait * 2, 60_000)
    })
    .finally(() => {
      running = undefined
      setStatus({ busy: false })
      if (again) { again = false; void syncNow() }
    })
  return running
}

async function run() {
  do {
    const { records, dirty } = getState()
    const changes = dirty.slice(0, BATCH).map(id => records[id]).filter((r): r is Rec => !!r)
    const out = await api('/api/sync', { since: conf.seq, changes })
    markSent(changes)
    merge(out.records)
    save({ seq: out.seq })
    // The server lost its data (new database): send everything again.
    if (out.reset) markAllDirty()
  } while (getState().dirty.length)
}

export async function connect(key: string) {
  await api('/api/backups', undefined, key)
  save({ key, seq: 0 })
  markAllDirty()
  setStatus({ on: true, error: undefined })
  await syncNow()
}
export function disconnect() {
  save(empty)
  setStatus({ on: false, error: undefined, lastAt: 0 })
}

export const listSnapshots = (): Promise<{ day: string; count: number }[]> => api('/api/backups').then(r => r.backups)
export const getSnapshot = (day: string): Promise<Rec[]> => api(`/api/backups/${day}`).then(r => r.records)

export function startSync() {
  let timer: ReturnType<typeof setTimeout> | undefined
  setOnEdit(() => { clearTimeout(timer); timer = setTimeout(syncNow, 1500) })
  addEventListener('online', () => void syncNow())
  document.addEventListener('visibilitychange', () => void syncNow())
  setInterval(() => { if (!document.hidden) void syncNow() }, 60_000)
  void syncNow()
}
