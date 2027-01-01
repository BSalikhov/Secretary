/** Web push with the platform's own cryptography: RFC 8291 (encryption) and RFC 8292 (VAPID). */
type Bytes = Uint8Array<ArrayBuffer>

export const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
export const unb64 = (s: string): Bytes => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))
const text = (s: string): Bytes => new TextEncoder().encode(s) as Bytes
function join(...parts: Uint8Array[]): Bytes {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0))
  let i = 0
  for (const p of parts) { out.set(p, i); i += p.length }
  return out
}

const P256 = { namedCurve: 'P-256' }
/** Both keys as the raw numbers, in URL-safe base64. */
export interface Keys { publicKey: string; privateKey: string }
function jwk({ publicKey, privateKey }: Keys): JsonWebKey {
  const p = unb64(publicKey)
  return { kty: 'EC', crv: 'P-256', x: b64(p.slice(1, 33)), y: b64(p.slice(33, 65)), d: privateKey, ext: true }
}
async function newKeys(name: 'ECDH' | 'ECDSA'): Promise<Keys> {
  const pair = await crypto.subtle.generateKey({ name, ...P256 }, true, name === 'ECDH' ? ['deriveBits'] : ['sign', 'verify']) as CryptoKeyPair
  const [raw, priv] = await Promise.all([crypto.subtle.exportKey('raw', pair.publicKey), crypto.subtle.exportKey('jwk', pair.privateKey)])
  return { publicKey: b64(new Uint8Array(raw as ArrayBuffer)), privateKey: (priv as JsonWebKey).d! }
}
export const newVapidKeys = () => newKeys('ECDSA')

async function hkdf(salt: Bytes, secret: Bytes, info: Bytes, length: number): Promise<Bytes> {
  const key = await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits'])
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, key, length * 8))
}

/** One encrypted record. `fixed` is only for checking against the standard's example. */
export async function encrypt(message: Bytes, p256dh: string, auth: string, fixed?: Keys & { salt: Bytes }): Promise<Bytes> {
  const own = fixed ?? await newKeys('ECDH'), salt = fixed?.salt ?? crypto.getRandomValues(new Uint8Array(16))
  const theirs = unb64(p256dh), ours = unb64(own.publicKey)
  const [priv, pub] = await Promise.all([
    crypto.subtle.importKey('jwk', jwk(own), { name: 'ECDH', ...P256 }, false, ['deriveBits']),
    crypto.subtle.importKey('raw', theirs, { name: 'ECDH', ...P256 }, false, []),
  ])
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: pub } as EcdhKeyDeriveParams, priv, 256))
  const secret = await hkdf(unb64(auth), shared, join(text('WebPush: info\0'), theirs, ours), 32)
  const [key, iv] = await Promise.all([
    hkdf(salt, secret, text('Content-Encoding: aes128gcm\0'), 16), hkdf(salt, secret, text('Content-Encoding: nonce\0'), 12),
  ])
  const aes = await crypto.subtle.importKey('raw', key, 'AES-GCM', false, ['encrypt'])
  // 2 marks the last record. The header says 4096 bytes a record, and a 65-byte key follows.
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, join(message, new Uint8Array([2]))))
  return join(salt, new Uint8Array([0, 0, 16, 0, 65]), ours, data)
}

/** Proves to the push service who is sending. `contact` is this app's address. */
export async function vapidHeader(endpoint: string, contact: string, keys: Keys): Promise<string> {
  const part = (o: object) => b64(text(JSON.stringify(o)))
  const unsigned = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({
    aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: contact,
  })}`
  const key = await crypto.subtle.importKey('jwk', jwk(keys), { name: 'ECDSA', ...P256 }, false, ['sign'])
  const signature = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, text(unsigned)))
  return `vapid t=${unsigned}.${b64(signature)}, k=${keys.publicKey}`
}

export interface Subscription { endpoint: string; keys: { p256dh: string; auth: string } }
export async function send(sub: Subscription, message: object, seconds: number, contact: string, keys: Keys): Promise<number> {
  const body = await encrypt(text(JSON.stringify(message)), sub.keys.p256dh, sub.keys.auth)
  const res = await fetch(sub.endpoint, { method: 'POST', body, headers: {
    authorization: await vapidHeader(sub.endpoint, contact, keys),
    'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', urgency: 'high', ttl: String(Math.max(0, Math.floor(seconds))),
  } })
  return res.status
}
