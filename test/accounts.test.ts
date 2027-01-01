import { beforeEach, expect, test, vi } from 'vitest'
import worker, { type Env } from '../worker/index'
import { b64 } from '../worker/push'
import { d1 } from './d1'

const KEY = 'the-server-key-123'
let env: Env
type Answer = { status: number; body: any }
async function call(path: string, body?: unknown, token = '', ip = '1.1.1.1'): Promise<Answer> {
  const res = await worker.fetch(new Request('https://app.example' + path, {
    method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined,
    headers: { ...(token && { authorization: `Bearer ${token}` }), 'cf-connecting-ip': ip },
  }), env)
  return { status: res.status, body: await res.json() }
}
/** What a device makes from a password. The server never sees the password. */
const proof = (s: string) => b64(new Uint8Array(32).fill(0).map((_, i) => s.charCodeAt(i % s.length)))
const rec = (id: string, title: string, updatedAt = 10) => ({ id, type: 'item', title, updatedAt })
const sync = (token: string, ...changes: any[]) => call('/api/sync', { since: 0, changes }, token)
const invite = async (user?: string) => (await call('/api/people/invite', { user }, KEY)).body.invite as string
const join = async (name: string, pass = name) => (await call('/api/auth/join', { invite: await invite(), name, verifier: proof(pass) })).body
beforeEach(() => { env = { DB: d1(), SYNC_KEY: KEY }; vi.useRealTimers() })

test('nobody can register without an invitation', async () => {
  for (const code of ['', 'guess', undefined])
    expect((await call('/api/auth/join', { invite: code, name: 'Eve', verifier: proof('x') })).status).toBe(410)
})
test('an invited person signs in and sees only their own data', async () => {
  const mum = await join('Mum'), dad = await join('Dad')
  await sync(KEY, rec('1', 'mine'))
  await sync(mum.token, rec('1', 'hers'), rec('2', 'hers too'))
  const titles = async (t: string) => (await sync(t)).body.records.map((r: any) => r.title)
  expect(await titles(KEY)).toEqual(['mine'])
  expect(await titles(mum.token)).toEqual(['hers', 'hers too'])
  expect(await titles(dad.token)).toEqual([])
  expect(mum.user).toMatchObject({ name: 'Mum', role: 'member' })
})
test('server backups are separate too', async () => {
  const mum = await join('Mum')
  await sync(KEY, rec('1', 'mine')); await sync(KEY)
  await sync(mum.token, rec('2', 'hers')); await sync(mum.token)
  const { body: { backups: [b] } } = await call('/api/backups', undefined, mum.token)
  expect(b.count).toBe(1)
  expect((await call(`/api/backups/${b.day}`, undefined, mum.token)).body.records.map((r: any) => r.title)).toEqual(['hers'])
})
test('signs in on another device by name, in any case, and password', async () => {
  const mum = await join('Mum', 'secret')
  await sync(mum.token, rec('1', 'hers'))
  const again = await call('/api/auth/login', { name: ' mUM ', verifier: proof('secret') })
  expect(again.status).toBe(200)
  expect((await sync(again.body.token)).body.records).toHaveLength(1)
  expect((await call('/api/auth/login', { name: 'Mum', verifier: proof('wrong') })).status).toBe(401)
  expect((await call('/api/auth/login', { name: 'Nobody', verifier: proof('secret') })).status).toBe(401)
})
test('guessing is slowed down, without locking the person out elsewhere', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: 1e12 })
  await join('Mum', 'secret')
  const attempt = (pass: string, ip: string) => call('/api/auth/login', { name: 'Mum', verifier: proof(pass) }, '', ip)
  for (let i = 0; i < 5; i++) expect((await attempt('no', '6.6.6.6')).status).toBe(401)
  const blocked = await attempt('secret', '6.6.6.6')
  expect(blocked.status).toBe(429)
  expect(blocked.body.minutes).toBe(1)
  expect((await attempt('secret', '1.1.1.1')).status).toBe(200)
  vi.setSystemTime(1e12 + 61_000)
  expect((await attempt('secret', '6.6.6.6')).status).toBe(200)
  expect((await attempt('no', '6.6.6.6')).status).toBe(401)
})
test('an invitation works once, and for a week', async () => {
  vi.useFakeTimers({ toFake: ['Date'], now: 1e12 })
  const code = await invite()
  expect((await call('/api/auth/invite', { invite: code })).status).toBe(200)
  expect((await call('/api/auth/join', { invite: code, name: 'A', verifier: proof('a') })).status).toBe(200)
  expect((await call('/api/auth/join', { invite: code, name: 'B', verifier: proof('b') })).status).toBe(410)
  const old = await invite()
  vi.setSystemTime(1e12 + 8 * 864e5)
  expect((await call('/api/auth/invite', { invite: old })).status).toBe(410)
})
test('a taken name is refused without using up the invitation', async () => {
  await join('Mum')
  const code = await invite()
  expect((await call('/api/auth/join', { invite: code, name: 'MUM', verifier: proof('b') })).status).toBe(409)
  expect((await call('/api/auth/join', { invite: code, name: 'Aunt', verifier: proof('b') })).status).toBe(200)
})
test('signing out ends that session only', async () => {
  const one = await join('Mum'), two = (await call('/api/auth/login', { name: 'Mum', verifier: proof('Mum') })).body
  await call('/api/auth/logout', {}, one.token)
  expect((await sync(one.token)).status).toBe(401)
  expect((await sync(two.token)).status).toBe(200)
})
test('only the owner can invite, see and remove people', async () => {
  const mum = await join('Mum'), dad = await join('Dad')
  expect((await call('/api/people/invite', {}, mum.token)).status).toBe(403)
  expect((await call('/api/people/remove', { user: dad.user.id }, mum.token)).status).toBe(403)
  expect((await call('/api/account', undefined, mum.token)).body).toEqual({ user: mum.user })
  expect((await call('/api/account', undefined, KEY)).body.people.map((p: any) => p.name)).toEqual(['Mum', 'Dad'])
  expect((await call('/api/people/remove', { user: 'owner' }, KEY)).status).toBe(404)
})
test('removing someone deletes their data and ends their sessions', async () => {
  const mum = await join('Mum')
  await sync(mum.token, rec('1', 'hers')); await sync(KEY, rec('1', 'mine'))
  expect((await call('/api/people/remove', { user: mum.user.id }, KEY)).status).toBe(200)
  expect((await sync(mum.token)).status).toBe(401)
  expect((await env.DB.prepare(`SELECT COUNT(*) AS n FROM user_records WHERE user <> 'owner'`).all<any>()).results[0]!.n).toBe(0)
  expect((await sync(KEY)).body.records).toHaveLength(1)
})
test('a forgotten password is reset with a link from the owner, keeping the data', async () => {
  const mum = await join('Mum', 'old')
  await sync(mum.token, rec('1', 'hers'))
  const code = await invite(mum.user.id)
  expect((await call('/api/auth/invite', { invite: code })).body).toEqual({ name: 'Mum' })
  const back = await call('/api/auth/join', { invite: code, name: 'Ignored', verifier: proof('new') })
  expect(back.body.user).toEqual(mum.user)
  expect((await sync(back.body.token)).body.records).toHaveLength(1)
  expect((await sync(mum.token)).status).toBe(401)
  expect((await call('/api/auth/login', { name: 'Mum', verifier: proof('old') })).status).toBe(401)
})
test('the owner sets a name and password with the server key, then signs in with them', async () => {
  await sync(KEY, rec('1', 'mine'))
  expect((await call('/api/account', undefined, KEY)).body.user).toEqual({ id: 'owner', name: '', role: 'owner' })
  const set = await call('/api/account/password', { name: 'Me', verifier: proof('pw') }, KEY)
  expect(set.body.user).toEqual({ id: 'owner', name: 'Me', role: 'owner' })
  const login = (await call('/api/auth/login', { name: 'me', verifier: proof('pw') })).body
  expect((await sync(login.token)).body.records.map((r: any) => r.title)).toEqual(['mine'])
  expect((await call('/api/people/invite', {}, login.token)).status).toBe(200)
  expect((await sync(KEY)).status).toBe(200)
})
test('changing a password needs the current one and signs out other devices', async () => {
  const mum = await join('Mum', 'old'), other = (await call('/api/auth/login', { name: 'Mum', verifier: proof('old') })).body
  expect((await call('/api/account/password', { current: proof('bad'), verifier: proof('new') }, mum.token)).status).toBe(401)
  const done = await call('/api/account/password', { current: proof('old'), verifier: proof('new') }, mum.token)
  expect(done.status).toBe(200)
  expect((await sync(other.token)).status).toBe(401)
  expect((await sync(done.body.token)).status).toBe(200)
})
test('passwords and sessions are stored only as hashes', async () => {
  const mum = await join('Mum', 'secret')
  const all = JSON.stringify(await Promise.all(['users', 'sessions', 'invites'].map(t => env.DB.prepare(`SELECT * FROM ${t}`).all())))
  expect(all).not.toContain(mum.token)
  expect(all).not.toContain(proof('secret'))
})
test('data from before accounts becomes the owner\'s, once, and the old tables are kept', async () => {
  const run = (sql: string) => env.DB.prepare(sql).all()
  await run(`CREATE TABLE records (id TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at INTEGER NOT NULL, seq INTEGER NOT NULL)`)
  await run(`CREATE TABLE backups (day TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (day, id))`)
  await run(`CREATE TABLE devices (endpoint TEXT PRIMARY KEY, subscription TEXT NOT NULL, contact TEXT NOT NULL, reminders TEXT NOT NULL, next_at INTEGER)`)
  await run(`INSERT INTO records VALUES ('1', '${JSON.stringify(rec('1', 'old'))}', 10, 7)`)
  await run(`INSERT INTO backups VALUES ('2026-12-31', '1', '${JSON.stringify(rec('1', 'older'))}')`)
  await run(`INSERT INTO devices VALUES ('https://p', '{}', 'c', '[]', NULL)`)
  const first = await call('/api/sync', { since: 7, changes: [] }, KEY)
  expect(first.body).toEqual({ seq: 7, reset: false, records: [] })
  expect((await sync(KEY)).body.records.map((r: any) => r.title)).toEqual(['old'])
  expect((await call('/api/backups', undefined, KEY)).body.backups.map((b: any) => b.day)).toContain('2026-12-31')
  expect((await run(`SELECT user FROM user_devices`)).results).toEqual([{ user: 'owner' }])
  await sync(KEY, { id: '1', type: 'item', deleted: true, updatedAt: 20 })
  env.DB = { ...env.DB }
  expect((await sync(KEY)).body.records[0].deleted).toBe(true)
  expect((await run(`SELECT id FROM records`)).results).toHaveLength(1)
})
test('reminders look only at their own person\'s marks', async () => {
  const mum = await join('Mum'), id = 'prayer:2027-01-01:asr', now = Date.UTC(2027, 0, 1, 10)
  vi.useFakeTimers({ toFake: ['Date'], now })
  const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])
  const keys = { p256dh: b64(new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey))), auth: b64(new Uint8Array(16)) }
  const sent: string[] = []
  vi.stubGlobal('fetch', async (u: string) => { sent.push(u); return new Response(null, { status: 201 }) })
  for (const [t, endpoint] of [[KEY, 'https://p/me'], [mum.token, 'https://p/mum']] as const)
    await call('/api/push', { subscription: { endpoint, keys }, reminders: [{ at: now, until: now + 1e6, title: 'a', body: 'b', tag: 'c', unless: id }] }, t)
  await sync(KEY, { id, type: 'prayer', mark: 'ontime', updatedAt: 1 })
  expect((await call('/api/push/remove', { endpoint: 'https://p/mum' }, KEY)).status).toBe(200)
  await worker.scheduled({}, env)
  vi.unstubAllGlobals()
  expect(sent).toEqual(['https://p/mum'])
})
test('malformed account requests are refused', async () => {
  for (const b of [{}, { name: 'x' }, { name: 'x', verifier: 'short' }, { name: 5, verifier: proof('x') }])
    expect((await call('/api/auth/login', b)).status).toBe(400)
  const code = await invite()
  for (const name of ['', '   ', 'x'.repeat(41)]) expect((await call('/api/auth/join', { invite: code, name, verifier: proof('x') })).status).toBe(400)
  expect((await call('/api/account')).status).toBe(401)
})
