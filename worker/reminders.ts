import type { DB } from './index'
import { newVapidKeys, send, unb64, type Keys, type Subscription } from './push'

/** Sent at `at`, unless the record `unless` exists by then. Pointless after `until`. Times are in ms. A tap opens `open`, a page of the app. */
export interface Reminder { at: number; until: number; title: string; body: string; tag: string; unless?: string; open?: string }

export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  // next_at lets the job that runs every minute read only devices with something to send.
  `CREATE TABLE IF NOT EXISTS user_devices (endpoint TEXT PRIMARY KEY, user TEXT NOT NULL, subscription TEXT NOT NULL, contact TEXT NOT NULL, reminders TEXT NOT NULL, next_at INTEGER)`,
]
/** A reminder that could not be sent is tried again for this long. */
const LATE = 15 * 60_000

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

/** Made once, on first use. A subscription works only with the keys it was made for. */
async function vapidKeys(db: DB): Promise<Keys> {
  const read = async () => (await db.prepare(`SELECT value FROM settings WHERE name = 'vapid'`).all<{ value: string }>()).results[0]
  let row = await read()
  if (!row) {
    await db.prepare(`INSERT OR IGNORE INTO settings (name, value) VALUES ('vapid', ?1)`).bind(JSON.stringify(await newVapidKeys())).all()
    row = await read()
  }
  return JSON.parse(row!.value)
}

function size(s: unknown): number { try { return typeof s === 'string' ? unb64(s).length : 0 } catch { return 0 } }
const isText = (s: unknown, max: number) => typeof s === 'string' && s.length <= max
function isSubscription(s: any): s is Subscription {
  if (!isText(s?.endpoint, 2000) || !URL.canParse(s.endpoint) || new URL(s.endpoint).protocol !== 'https:') return false
  return size(s.keys?.p256dh) === 65 && size(s.keys?.auth) === 16
}
const isReminder = (r: any): r is Reminder => Number.isSafeInteger(r?.at) && Number.isSafeInteger(r.until)
  && isText(r.title, 200) && isText(r.body, 400) && isText(r.tag, 100) && (r.unless === undefined || isText(r.unless, 100))
  && (r.open === undefined || (isText(r.open, 100) && /^#\/[\w/-]*$/.test(r.open)))

export async function handlePush(req: Request, db: DB, path: string, user: string): Promise<Response> {
  if (path === '/api/push' && req.method === 'GET') return json({ key: (await vapidKeys(db)).publicKey })
  if (req.method !== 'POST') return json({ error: 'Not found' }, 404)
  let body: any
  try { body = await req.json() } catch { return json({ error: 'Body must be JSON' }, 400) }

  if (path === '/api/push') {
    const { subscription: s, reminders } = body ?? {}
    if (!isSubscription(s) || !Array.isArray(reminders) || reminders.length > 500 || !reminders.every(isReminder))
      return json({ error: 'Expected { subscription, reminders } with at most 500 reminders' }, 400)
    const list = reminders.toSorted((a, b) => a.at - b.at)
    await db.prepare(`INSERT OR REPLACE INTO user_devices (endpoint, subscription, contact, reminders, next_at, user) VALUES (?1, ?2, ?3, ?4, ?5, ?6)`)
      .bind(s.endpoint, JSON.stringify({ endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }), new URL(req.url).origin,
        JSON.stringify(list), list[0]?.at ?? null, user).all()
    return json({ ok: true })
  }
  if (!isText(body?.endpoint, 2000)) return json({ error: 'Expected { endpoint }' }, 400)
  if (path === '/api/push/remove') {
    await db.prepare(`DELETE FROM user_devices WHERE endpoint = ?1 AND user = ?2`).bind(body.endpoint, user).all()
    return json({ ok: true })
  }
  if (path === '/api/push/test') {
    if (!isText(body.title, 200) || !isText(body.body, 400)) return json({ error: 'Expected { endpoint, title, body }' }, 400)
    const { results: [d] } = await db.prepare(`SELECT * FROM user_devices WHERE endpoint = ?1 AND user = ?2`).bind(body.endpoint, user).all<Device>()
    if (!d) return json({ error: 'No such device' }, 404)
    const status = await send(JSON.parse(d.subscription), { title: body.title, body: body.body, tag: 'test' }, 300, d.contact, await vapidKeys(db)).catch(() => 0)
    return status >= 200 && status < 300 ? json({ ok: true }) : json({ error: `The push service answered ${status}` }, 502)
  }
  return json({ error: 'Not found' }, 404)
}

interface Device { endpoint: string; user: string; subscription: string; contact: string; reminders: string }

/** Runs every minute. */
export async function sendDue(db: DB) {
  const now = Date.now()
  const { results } = await db.prepare(`SELECT * FROM user_devices WHERE next_at <= ?1`).bind(now).all<Device>()
  if (!results.length) return
  const keys = await vapidKeys(db)
  await Promise.all(results.map(d => sendTo(d, now, db, keys)))
}

async function sendTo(d: Device, now: number, db: DB, keys: Keys) {
  const all: Reminder[] = JSON.parse(d.reminders)
  const keep = all.filter(r => r.at > now)
  for (const r of all) {
    if (r.at > now || r.at <= now - LATE || r.until <= now || await isMarked(r, d.user, db)) continue
    const { title, body, tag, open } = r
    const status = await send(JSON.parse(d.subscription), { title, body, tag, open }, (r.until - now) / 1000, d.contact, keys).catch(() => 0)
    if (status === 404 || status === 410) {
      await db.prepare(`DELETE FROM user_devices WHERE endpoint = ?1`).bind(d.endpoint).all()
      return
    }
    if (status < 200 || status >= 300) keep.push(r)
  }
  keep.sort((a, b) => a.at - b.at)
  // Only if the app has not sent a new schedule meanwhile.
  await db.prepare(`UPDATE user_devices SET reminders = ?2, next_at = ?3 WHERE endpoint = ?1 AND reminders = ?4`)
    .bind(d.endpoint, JSON.stringify(keep), keep[0]?.at ?? null, d.reminders).all()
}
async function isMarked(r: Reminder, user: string, db: DB): Promise<boolean> {
  if (!r.unless) return false
  const { results: [row] } = await db.prepare(`SELECT data FROM user_records WHERE user = ?1 AND id = ?2`).bind(user, r.unless).all<{ data: string }>()
  return !!row && !JSON.parse(row.data).deleted
}
