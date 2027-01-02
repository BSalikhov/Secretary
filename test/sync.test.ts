import { beforeEach, expect, test, vi } from 'vitest'
import worker, { type Env } from '../worker/index'
import { d1 } from './d1'

const KEY = 'сир key'
let env: Env
const call = (path: string, body?: unknown, key = KEY) => worker.fetch(new Request('https://x' + path, {
  method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined, headers: { authorization: `Bearer ${encodeURIComponent(key)}` },
}), env)
const sync = async (since: number, ...changes: any[]) => (await call('/api/sync', { since, changes })).json() as any
const rec = (id: string, updatedAt: number, title = id) => ({ id, type: 'item', updatedAt, title })
beforeEach(() => { env = { DB: d1(), SYNC_KEY: KEY }; localStorage.clear(); vi.useRealTimers() })

test('needs the right key', async () => {
  expect((await call('/api/backups', undefined, 'nope')).status).toBe(401)
  env.SYNC_KEY = undefined
  expect((await call('/api/backups')).status).toBe(503)
})
test('devices exchange changes; the newest edit wins', async () => {
  const a = await sync(0, rec('1', 10), rec('2', 10))
  expect((await sync(0)).records).toHaveLength(2)
  await sync(a.seq, rec('1', 20, 'newer'))
  await sync(a.seq, rec('1', 15, 'stale'))
  expect((await sync(a.seq)).records).toEqual([rec('1', 20, 'newer')])
})
test('rejects malformed input', async () => {
  for (const b of [{}, { since: 0, changes: [{ id: 'x' }] }, { since: -1, changes: [] }])
    expect((await call('/api/sync', b)).status).toBe(400)
})
test('snapshots the state before each day\'s first sync and keeps 30', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  for (let i = 0; i < 33; i++) {
    vi.setSystemTime(Date.UTC(2027, 0, 1 + i))
    await sync(0, rec('1', i + 1, `day ${i}`))
    await sync(0, rec(`extra${i}`, 1))
  }
  const { backups } = await (await call('/api/backups')).json() as any
  expect(backups).toHaveLength(30)
  expect(backups[0]).toEqual({ day: '2027-02-02', count: 33 })
  const { records } = await (await call('/api/backups/2027-02-02')).json() as any
  expect(records.find((r: any) => r.id === '1').title).toBe('day 31')
  expect((await call('/api/backups/2020-01-01')).status).toBe(404)
})
test('only the first sync of a day goes through the old backups, as D1 counts the rows read', async () => {
  await sync(0, rec('1', 1))
  await sync(0)
  const run: string[] = [], prepare = env.DB.prepare
  env.DB.prepare = sql => { run.push(sql); return prepare(sql) }
  await sync(0, rec('1', 2))
  expect(run.filter(sql => sql.includes('user_backups'))).toEqual([expect.stringMatching(/^SELECT 1 .* LIMIT 1$/)])
})
test('client: 250 records upload in batches, and again after the database is replaced', async () => {
  vi.stubGlobal('fetch', (p: string, init: RequestInit) => worker.fetch(new Request('https://x' + p, init), env))
  const { put, getState } = await import('../src/lib/store')
  const { connect, syncNow } = await import('../src/lib/sync')
  put(...Array.from({ length: 250 }, (_, i) => ({ id: `r${i}`, title: 't' })))
  await connect(KEY)
  expect(getState().dirty).toEqual([])
  expect((await sync(0)).records).toHaveLength(250)
  env.DB = d1()
  await syncNow()
  expect((await sync(0)).records).toHaveLength(250)
  await expect(connect('wrong')).rejects.toThrow('refused this sync key')
})
test('client: tries again a few seconds after losing the connection', async () => {
  vi.useFakeTimers()
  let online = true, calls = 0
  vi.stubGlobal('fetch', async (p: string, init: RequestInit) => {
    calls++
    if (!online) throw new TypeError('Failed to fetch')
    return worker.fetch(new Request('https://x' + p, init), env)
  })
  const { put, getState } = await import('../src/lib/store')
  const { connect, forget, syncNow, syncStatus } = await import('../src/lib/sync')
  await connect(KEY)
  online = false
  put({ id: 'offline', title: 't' })
  await syncNow()
  expect(syncStatus.value.error?.message).toContain('No connection')
  await vi.advanceTimersByTimeAsync(5000)
  online = true
  await vi.advanceTimersByTimeAsync(10_000)
  // The key check hashes on a real thread, which fake timers don't wait for.
  await vi.waitFor(() => expect(syncStatus.value).toMatchObject({ busy: false, error: undefined }))
  expect(getState().dirty).toEqual([])
  const settled = calls
  await vi.advanceTimersByTimeAsync(120_000)
  expect(calls).toBe(settled)
  forget()
})
test('accepts the key however its symbols are encoded, and ignores stray spaces around it', async () => {
  const status = async (header: string) => (await worker.fetch(new Request('https://x/api/backups', { headers: { authorization: header } }), env)).status
  env.SYNC_KEY = "Long!key*(it's) 100%\n"
  const key = env.SYNC_KEY.trim()
  const strict = encodeURIComponent(key).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase())
  expect(await status(`Bearer ${encodeURIComponent(key)}`)).toBe(200)
  expect(await status(`Bearer ${strict}`)).toBe(200)
  expect(await status(`Bearer ${strict}x`)).toBe(401)
  expect(await status('Bearer %')).toBe(401)
  expect(await status('Bearer ')).toBe(401)
  env.SYNC_KEY = ' \n'
  expect(await status('Bearer ')).toBe(503)
})
