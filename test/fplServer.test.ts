import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import worker, { type Env } from '../worker/index'
import { b64 } from '../worker/push'
import { d1 } from './d1'

let env: Env, asked: { url: string; cf: any }[], reply: () => Response
const get = (path: string, key = 'the-server-key-123', method = 'GET') =>
  worker.fetch(new Request('https://app.example' + path, { method, headers: { authorization: `Bearer ${key}` } }), env)
beforeEach(() => {
  env = { DB: d1(), SYNC_KEY: 'the-server-key-123' }; asked = []; reply = () => Response.json({ elements: [1] })
  vi.stubGlobal('fetch', async (url: string, init: any) => { asked.push({ url, cf: init.cf }); return reply() })
})
afterEach(() => vi.unstubAllGlobals())

test('each address of ours leads to one of FPL\'s, and its answer is passed on', async () => {
  const pairs = { players: 'bootstrap-static', fixtures: 'fixtures', 'gameweek/18': 'event/18/live', 'team/1234': 'entry/1234', 'history/1234': 'entry/1234/history', 'transfers/1234': 'entry/1234/transfers', 'picks/1234/18': 'entry/1234/event/18/picks' }
  for (const [ours, theirs] of Object.entries(pairs)) {
    const res = await get(`/api/fpl/${ours}`)
    expect([res.status, await res.json()]).toEqual([200, { elements: [1] }])
    expect(asked.at(-1)!.url).toBe(`https://fantasy.premierleague.com/api/${theirs}/`)
  }
})
test('one copy is shared for a while: minutes for players, days for a finished gameweek', async () => {
  await get('/api/fpl/players'); await get('/api/fpl/gameweek/18')
  expect(asked.map(a => a.cf.cacheTtlByStatus['200-299'])).toEqual([900, 604_800])
  // A failure is not kept.
  expect(asked[0]!.cf.cacheTtlByStatus['400-599']).toBe(0)
})
test('only for people who are signed in', async () => {
  expect((await get('/api/fpl/players', 'guess')).status).toBe(401)
  expect(asked).toEqual([])
})
test('only for the owner, not for others in the family', async () => {
  const post = async (path: string, body: unknown) => (await worker.fetch(new Request('https://app.example' + path, { method: 'POST', body: JSON.stringify(body), headers: { authorization: 'Bearer the-server-key-123' } }), env)).json() as Promise<any>
  const { invite } = await post('/api/people/invite', {}), { token } = await post('/api/auth/join', { invite, name: 'Mum', verifier: b64(new Uint8Array(32).fill(7)) })
  expect((await get('/api/backups', token)).status).toBe(200)
  expect((await get('/api/fpl/players', token)).status).toBe(404)
  expect(asked).toEqual([])
})
test('nothing else can be fetched through it', async () => {
  for (const p of ['', '/', '/me', '/team/12a', '/team/1/../../login', '/gameweek/0', '/gameweek/39', '/picks/1', '/players/x', '/team/12345678901'])
    expect((await get(`/api/fpl${p}`)).status).toBe(404)
  expect((await get('/api/fpl/players', undefined, 'POST')).status).toBe(404)
  expect(asked).toEqual([])
})
test('a team that does not exist is not found; any other failure is ours to explain', async () => {
  reply = () => Response.json({ detail: 'Not found.' }, { status: 404 })
  expect((await get('/api/fpl/team/1')).status).toBe(404)
  // While FPL updates. 503 would mean that our own server has no key.
  reply = () => new Response('The game is being updated.', { status: 503 })
  expect((await get('/api/fpl/players')).status).toBe(502)
  reply = () => { throw new Error('no connection') }
  expect((await get('/api/fpl/players')).status).toBe(502)
})
