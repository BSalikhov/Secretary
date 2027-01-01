import { shallowRef } from 'vue'
import { AppError } from './i18n'
import { getState, markAllDirty, markSent, merge, setOnEdit, type Rec } from './store'

export interface Account { id: string; name: string; role: 'owner' | 'member' }
/** `key` is a session's token, or the server's own key on the owner's first devices. */
interface Conf { key: string; seq: number; lastAt: number; user?: Account }
export interface SyncStatus { on: boolean; busy: boolean; error?: Error; lastAt: number }

const KEY = 'secretary.sync'
const BATCH = 100
const empty: Conf = { key: '', seq: 0, lastAt: 0 }
const read = (): Conf => { try { return { ...empty, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') } } catch { return empty } }
let conf = read()
/** Who is signed in here. */
export const account = shallowRef<Account | undefined>(conf.user)
export const syncStatus = shallowRef<SyncStatus>({ on: !!conf.key, busy: false, lastAt: conf.lastAt })
const setStatus = (s: Partial<SyncStatus>) => { syncStatus.value = { ...syncStatus.value, ...s } }
const save = (c: Partial<Conf>) => {
  conf = { ...conf, ...c }
  localStorage.setItem(KEY, JSON.stringify(conf))
  if (account.value !== conf.user) account.value = conf.user
}
export const setAccount = (user: Account) => save({ user })

type ErrorKey = AppError['key']

/** Calls the server as the person signed in. `errors` names what an answer means for this call. */
export async function api(path: string, body?: unknown, key = conf.key, errors: Record<number, ErrorKey> = {}): Promise<any> {
  let res: Response
  try {
    res = await fetch(path, {
      method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined,
      headers: { authorization: `Bearer ${encodeURIComponent(key)}`, 'content-type': 'application/json' },
    })
  } catch { throw new AppError('offline') }
  const known = errors[res.status]
  if (known) throw new AppError(known, res.status === 429 ? (await res.json()).minutes : 0)
  if (res.status === 401) throw new AppError(conf.user && key === conf.key ? 'signedOut' : 'wrongKey')
  if (res.status === 503) throw new AppError('noKey')
  if (!res.ok || !res.headers.get('content-type')?.includes('json')) throw new AppError('server', res.status)
  return res.json()
}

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
      setStatus({ error: e })
      if (!(e instanceof AppError && e.key === 'offline')) return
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

/** With the server's own key, as the owner. */
export async function connect(key: string) {
  const { user } = await api('/api/account', undefined, key)
  await start(key, user)
}
/** Begins to sync as this person. What is already on the device is added to their data. */
export async function start(key: string, user: Account) {
  save({ key, user, seq: 0 })
  markAllDirty()
  setStatus({ on: true, error: undefined })
  await syncNow()
}
/** Switches to a new session of the same person. */
export const renew = (key: string, user: Account) => save({ key, user })
/** Ends syncing here. The data on the device stays; see signOut for leaving. */
export function forget() {
  clearTimeout(retry)
  save({ ...empty, user: undefined })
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
  // Devices connected before there were accounts don't know whose they are.
  if (conf.key && !conf.user) api('/api/account').then(r => setAccount(r.user)).catch(() => {})
  void syncNow()
}
