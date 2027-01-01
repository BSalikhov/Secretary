import { beforeEach, expect, test, vi } from 'vitest'
import worker, { type Env } from '../worker/index'
import { b64, encrypt, unb64, vapidHeader, newVapidKeys } from '../worker/push'
import { d1 } from './d1'

let env: Env
let sent: { url: string; init: RequestInit & { headers: Record<string, string>; body: Uint8Array<ArrayBuffer> } }[]
let answer: number
const call = (path: string, body?: unknown, key = 'k') => worker.fetch(new Request('https://app.example' + path, {
  method: body ? 'POST' : 'GET', body: body ? JSON.stringify(body) : undefined, headers: { authorization: `Bearer ${key}` },
}), env)
/** A browser's side of a subscription: it can read what it is sent. */
async function browser() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', pair.publicKey)), auth = crypto.getRandomValues(new Uint8Array(16))
  const hkdf = async (salt: Uint8Array<ArrayBuffer>, ikm: Uint8Array<ArrayBuffer>, info: Uint8Array<ArrayBuffer>, n: number) => new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8))
  const text = (s: string) => new TextEncoder().encode(s)
  const join = (...a: Uint8Array[]) => new Uint8Array(a.flatMap(x => [...x]))
  return {
    endpoint: 'https://web.push.apple.com/abc', keys: { p256dh: b64(pub), auth: b64(auth) },
    async read(body: Uint8Array<ArrayBuffer>) {
      const salt = body.slice(0, 16), theirs = body.slice(21, 86), data = body.slice(86)
      const shared = new Uint8Array(await crypto.subtle.deriveBits(
        { name: 'ECDH', public: await crypto.subtle.importKey('raw', theirs, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, pair.privateKey, 256))
      const ikm = await hkdf(auth, shared, join(text('WebPush: info\0'), pub, theirs), 32)
      const key = await crypto.subtle.importKey('raw', await hkdf(salt, ikm, text('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['decrypt'])
      const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: await hkdf(salt, ikm, text('Content-Encoding: nonce\0'), 12) }, key, data))
      return JSON.parse(new TextDecoder().decode(plain.slice(0, -1)))
    },
  }
}
const START = Date.UTC(2026, 11, 31, 10, 22)
const MIN = 60_000
const reminder = (at: number, title: string, extra = {}) => ({ at, until: at + 100 * MIN, title, body: 'b', tag: 't', ...extra })
const at = (ms: number) => { vi.setSystemTime(ms); return worker.scheduled({}, env) }
beforeEach(() => {
  env = { DB: d1(), SYNC_KEY: 'k' }
  sent = []; answer = 201
  vi.useFakeTimers({ toFake: ['Date'], now: START - 5 * MIN })
  vi.stubGlobal('fetch', async (url: string, init: any) => { sent.push({ url, init }); return new Response(null, { status: answer }) })
})

test('encrypts exactly as the example in RFC 8291', async () => {
  const out = await encrypt(new TextEncoder().encode('When I grow up, I want to be a watermelon'),
    'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', 'BTBZMqHH6r4Tts7J_aSIgg', {
      salt: unb64('DGv6ra1nlYgDCS1FRnbzlw'),
      publicKey: 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
      privateKey: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw',
    })
  expect(b64(out)).toBe('DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN')
})
test('signs for the push service, for less than a day', async () => {
  const keys = await newVapidKeys()
  const [, jwt, k] = /^vapid t=([^,]+), k=(.+)$/.exec(await vapidHeader('https://web.push.apple.com/abc', 'https://app.example', keys))!
  const [head, claims, sig] = jwt!.split('.')
  const pub = await crypto.subtle.importKey('raw', unb64(k!), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify'])
  expect(await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, unb64(sig!), new TextEncoder().encode(`${head}.${claims}`))).toBe(true)
  const c = JSON.parse(new TextDecoder().decode(unb64(claims!)))
  expect(c).toMatchObject({ aud: 'https://web.push.apple.com', sub: 'https://app.example' })
  expect(c.exp - Date.now() / 1000).toBeLessThan(86_400)
})
test('needs the sync key, and always gives the same public key', async () => {
  expect((await call('/api/push', undefined, 'no')).status).toBe(401)
  const key = async () => (await (await call('/api/push')).json() as any).key
  const first = await key()
  expect(unb64(first)).toHaveLength(65)
  expect(await key()).toBe(first)
})
test('sends each reminder in its minute, readable only by that browser', async () => {
  const b = await browser()
  expect((await call('/api/push', { subscription: b, reminders: [reminder(START, 'Asr'), reminder(START + 75 * MIN, 'Later')] })).status).toBe(200)
  await at(START - MIN)
  expect(sent).toEqual([])
  await at(START + 1000)
  expect(sent).toHaveLength(1)
  expect(sent[0]!.url).toBe(b.endpoint)
  expect(sent[0]!.init.headers).toMatchObject({ 'content-encoding': 'aes128gcm', urgency: 'high', ttl: String(100 * 60 - 1) })
  expect(await b.read(sent[0]!.init.body)).toEqual({ title: 'Asr', body: 'b', tag: 't' })
  await at(START + MIN)
  expect(sent).toHaveLength(1)
  await at(START + 75 * MIN)
  expect(await b.read(sent[1]!.init.body)).toMatchObject({ title: 'Later' })
})
test('stays quiet about a prayer that is already marked, on any device', async () => {
  const b = await browser(), id = 'prayer:2026-12-31:asr'
  await call('/api/push', { subscription: b, reminders: [reminder(START, 'Ends soon', { unless: id })] })
  await call('/api/sync', { since: 0, changes: [{ id, type: 'prayer', mark: 'ontime', updatedAt: 1 }] })
  await at(START)
  expect(sent).toEqual([])
})
test('a mark that was cleared does not silence the reminder', async () => {
  const b = await browser(), id = 'prayer:2026-12-31:asr'
  await call('/api/push', { subscription: b, reminders: [reminder(START, 'Ends soon', { unless: id })] })
  await call('/api/sync', { since: 0, changes: [{ id, type: 'prayer', deleted: true, updatedAt: 1 }] })
  await at(START)
  expect(sent).toHaveLength(1)
})
test('a new schedule replaces the old one', async () => {
  const b = await browser()
  await call('/api/push', { subscription: b, reminders: [reminder(START, 'Old')] })
  await call('/api/push', { subscription: b, reminders: [reminder(START + 5 * MIN, 'New')] })
  await at(START)
  expect(sent).toEqual([])
  await at(START + 5 * MIN)
  expect(sent).toHaveLength(1)
})
test('tries again when the push service fails, but not for long', async () => {
  const b = await browser()
  await call('/api/push', { subscription: b, reminders: [reminder(START, 'Asr')] })
  answer = 503
  await at(START); await at(START + MIN)
  expect(sent).toHaveLength(2)
  await at(START + 20 * MIN); await at(START + 21 * MIN)
  expect(sent).toHaveLength(2)
})
test('forgets a device that removed the app or turned reminders off', async () => {
  const b = await browser(), two = [reminder(START, 'a'), reminder(START + MIN, 'b')]
  await call('/api/push', { subscription: b, reminders: two })
  answer = 410
  await at(START); await at(START + MIN)
  expect(sent).toHaveLength(1)
  await call('/api/push', { subscription: b, reminders: [reminder(START + 2 * MIN, 'c')] })
  await call('/api/push/remove', { endpoint: b.endpoint })
  await at(START + 2 * MIN)
  expect(sent).toHaveLength(1)
})
test('one device failing does not stop another', async () => {
  const a = await browser(), b = { ...await browser(), endpoint: 'https://fcm.googleapis.com/x' }
  for (const s of [a, b]) await call('/api/push', { subscription: s, reminders: [reminder(START, 'Asr')] })
  vi.stubGlobal('fetch', async (url: string, init: any) => { if (url === a.endpoint) throw new Error('down'); sent.push({ url, init }); return new Response(null, { status: 201 }) })
  await at(START)
  expect(sent.map(s => s.url)).toEqual([b.endpoint])
})
test('a test message goes out at once and reports the result', async () => {
  const b = await browser()
  await call('/api/push', { subscription: b, reminders: [] })
  const send = () => call('/api/push/test', { endpoint: b.endpoint, title: 'Works', body: 'x' })
  expect((await send()).status).toBe(200)
  expect(await b.read(sent[0]!.init.body)).toMatchObject({ title: 'Works' })
  answer = 403
  expect((await send()).status).toBe(502)
  expect((await call('/api/push/test', { endpoint: 'https://other.example', title: 'a', body: 'b' })).status).toBe(404)
})
test('rejects malformed subscriptions and schedules', async () => {
  const b = await browser()
  for (const body of [{}, { subscription: { ...b, endpoint: 'http://insecure.example' }, reminders: [] }, { subscription: { endpoint: b.endpoint }, reminders: [] },
    { subscription: { ...b, keys: { p256dh: 'AAAA', auth: b.keys.auth } }, reminders: [] },
    { subscription: b, reminders: [{ at: 'soon' }] }, { subscription: b, reminders: Array(501).fill(reminder(START, 'x')) }])
    expect((await call('/api/push', body)).status).toBe(400)
})
test('a reminder can say what a tap opens, but only inside the app', async () => {
  const b = await browser()
  const plan = (open: unknown) => call('/api/push', { subscription: b, reminders: [reminder(START, 'Read', { open })] })
  for (const bad of ['https://evil.example', '//evil.example', 'javascript:alert(1)', 5, '#/' + 'a'.repeat(200)]) expect((await plan(bad)).status).toBe(400)
  expect((await plan('#/books')).status).toBe(200)
  await at(START)
  expect(await b.read(sent[0]!.init.body)).toMatchObject({ title: 'Read', open: '#/books' })
})
