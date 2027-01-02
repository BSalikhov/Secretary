import { handleAccount, handleAuth, SCHEMA as ACCOUNTS, userOfSession, type User } from './accounts'
import { handleFpl } from './fpl'
import { handlePush, SCHEMA as REMINDERS, sendDue } from './reminders'

/** The parts of Cloudflare D1 (SQLite) used here. */
interface Stmt { bind(...v: unknown[]): Stmt; all<T>(): Promise<{ results: T[] }> }
export interface DB { prepare(sql: string): Stmt; batch(s: Stmt[]): Promise<{ results: any[] }[]> }
export interface Env { DB: DB; SYNC_KEY?: string; /** Another address for FPL, in tests. */ FPL_URL?: string }

const KEEP_BACKUPS = 30
const SCHEMA = [
  // seq grows with every accepted write, so a device can ask for "everything since".
  `CREATE TABLE IF NOT EXISTS user_records (user TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, updated_at INTEGER NOT NULL, seq INTEGER NOT NULL, PRIMARY KEY (user, id))`,
  `CREATE INDEX IF NOT EXISTS user_records_seq ON user_records (user, seq)`,
  `CREATE TABLE IF NOT EXISTS user_backups (user TEXT NOT NULL, day TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (user, day, id))`,
  ...REMINDERS,
  ...ACCOUNTS,
  // Before accounts there was one person, now the owner. Their data is copied once. The old tables stay as they were.
  `CREATE TABLE IF NOT EXISTS records (id TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at INTEGER NOT NULL, seq INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS backups (day TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (day, id))`,
  `CREATE TABLE IF NOT EXISTS devices (endpoint TEXT PRIMARY KEY, subscription TEXT NOT NULL, contact TEXT NOT NULL, reminders TEXT NOT NULL, next_at INTEGER)`,
  ...[
    `INSERT OR IGNORE INTO user_records (user, id, data, updated_at, seq) SELECT 'owner', id, data, updated_at, seq FROM records`,
    `INSERT OR IGNORE INTO user_backups (user, day, id, data) SELECT 'owner', day, id, data FROM backups`,
    `INSERT OR IGNORE INTO user_devices (endpoint, user, subscription, contact, reminders, next_at) SELECT endpoint, 'owner', subscription, contact, reminders, next_at FROM devices`,
  ].map(sql => `${sql} WHERE NOT EXISTS (SELECT 1 FROM settings WHERE name = 'accounts')`),
  `INSERT OR IGNORE INTO settings (name, value) VALUES ('accounts', '1')`,
]
const ready = new WeakSet<DB>()
async function prepare(db: DB) {
  if (ready.has(db)) return
  await db.batch(SCHEMA.map(s => db.prepare(s)))
  ready.add(db)
}

const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } })

const digest = async (s: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))
/** Compares hashes in constant time, so response time says nothing about the key. */
async function sameKey(a: string, b: string) {
  const [x, y] = await Promise.all([digest(a), digest(b)])
  return x.reduce((diff, byte, i) => diff | (byte ^ y[i]!), 0) === 0
}

/** Keys are sent URL-encoded, as headers can't hold every character. Encoders differ on symbols like "!". */
function sentKey(req: Request): string {
  const sent = req.headers.get('authorization')?.replace(/^Bearer /, '') ?? ''
  try { return decodeURIComponent(sent).trim() } catch { return '' }
}

const validRecord = (r: any) =>
  !!r && typeof r.id === 'string' && r.id.length > 0 && r.id.length <= 100 && typeof r.type === 'string'
  && Number.isSafeInteger(r.updatedAt) && JSON.stringify(r).length <= 200_000

async function sync(req: Request, db: DB, user: string): Promise<Response> {
  let body: any
  try { body = await req.json() } catch { return json({ error: 'Body must be JSON' }, 400) }
  const { since, changes } = body ?? {}
  if (!Number.isSafeInteger(since) || since < 0 || !Array.isArray(changes) || changes.length > 100 || !changes.every(validRecord))
    return json({ error: 'Expected { since, changes } with at most 100 valid records' }, 400)

  const day = new Date().toISOString().slice(0, 10)
  const [today, newest] = await db.batch([
    db.prepare(`SELECT 1 FROM user_backups WHERE user = ?1 AND day = ?2 LIMIT 1`).bind(user, day),
    db.prepare(`SELECT COALESCE(MAX(seq), 0) AS seq FROM user_records WHERE user = ?1`).bind(user),
  ])
  // Only once a day: looking for old backups reads every row of every backup, and D1 counts the rows read.
  if (!today!.results.length) await db.batch([
    db.prepare(`INSERT INTO user_backups (user, day, id, data) SELECT user, ?2, id, data FROM user_records
      WHERE user = ?1 AND NOT EXISTS (SELECT 1 FROM user_backups WHERE user = ?1 AND day = ?2)`).bind(user, day),
    db.prepare(`DELETE FROM user_backups WHERE user = ?1 AND day NOT IN
      (SELECT DISTINCT day FROM user_backups WHERE user = ?1 ORDER BY day DESC LIMIT ${KEEP_BACKUPS})`).bind(user),
  ])
  // A device that is ahead of the database was synced with one that no longer exists.
  const reset = since > newest!.results[0].seq
  const from = reset ? 0 : since

  const after = await db.batch([
    ...changes.map((r: any) => db.prepare(`INSERT INTO user_records (user, id, data, updated_at, seq)
      VALUES (?1, ?2, ?3, ?4, (SELECT COALESCE(MAX(seq), 0) + 1 FROM user_records WHERE user = ?1))
      ON CONFLICT (user, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at, seq = excluded.seq
      WHERE excluded.updated_at > user_records.updated_at`).bind(user, r.id, JSON.stringify(r), r.updatedAt)),
    db.prepare(`SELECT data, seq FROM user_records WHERE user = ?1 AND seq > ?2 ORDER BY seq`).bind(user, from),
  ])
  const rows = after.at(-1)!.results as { data: string; seq: number }[]
  return json({ seq: rows.at(-1)?.seq ?? from, reset, records: rows.map(r => JSON.parse(r.data)) })
}

const OWNER: User = { id: 'owner', name: '', role: 'owner' }

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(req.url), db = env.DB
    // Pasted secrets often end in a line break.
    const key = env.SYNC_KEY?.trim()
    if (!key) return json({ error: 'SYNC_KEY is not set' }, 503)
    await prepare(db)
    const open = await handleAuth(req, db, pathname)
    if (open) return open

    const sent = sentKey(req), withKey = await sameKey(sent, key)
    const me = withKey ? OWNER : await userOfSession(db, sent)
    if (!me) return json({ error: 'Not signed in' }, 401)

    const account = await handleAccount(req, db, pathname, me, sent, withKey)
    if (account) return account
    if (/^\/api\/push(\/|$)/.test(pathname)) return handlePush(req, db, pathname, me.id)
    if (me.role === 'owner' && /^\/api\/fpl(\/|$)/.test(pathname)) return handleFpl(req, pathname, env.FPL_URL)
    if (pathname === '/api/sync' && req.method === 'POST') return sync(req, db, me.id)
    if (req.method === 'GET' && /^\/api\/backups(\/|$)/.test(pathname)) {
      const day = pathname.split('/')[3]
      if (!day) {
        const { results } = await db.prepare(`SELECT day, COUNT(*) AS count FROM user_backups WHERE user = ?1 GROUP BY day ORDER BY day DESC`).bind(me.id).all()
        return json({ backups: results })
      }
      const { results } = await db.prepare(`SELECT data FROM user_backups WHERE user = ?1 AND day = ?2`).bind(me.id, day).all<{ data: string }>()
      return results.length ? json({ records: results.map(r => JSON.parse(r.data)) }) : json({ error: 'No such backup' }, 404)
    }
    return json({ error: 'Not found' }, 404)
  },

  async scheduled(_: unknown, env: Env) {
    await prepare(env.DB)
    await sendDue(env.DB)
  },
}
