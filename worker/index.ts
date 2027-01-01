import { handlePush, SCHEMA as REMINDERS, sendDue } from './reminders'

/** The parts of Cloudflare D1 (SQLite) used here. */
interface Stmt { bind(...v: unknown[]): Stmt; all<T>(): Promise<{ results: T[] }> }
export interface DB { prepare(sql: string): Stmt; batch(s: Stmt[]): Promise<{ results: any[] }[]> }
export interface Env { DB: DB; SYNC_KEY?: string }

const KEEP_BACKUPS = 30
const SCHEMA = [
  // seq grows with every accepted write, so a device can ask for "everything since".
  `CREATE TABLE IF NOT EXISTS records (id TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at INTEGER NOT NULL, seq INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS records_seq ON records (seq)`,
  `CREATE TABLE IF NOT EXISTS backups (day TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY (day, id))`,
  ...REMINDERS,
]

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

async function sync(req: Request, db: DB): Promise<Response> {
  let body: any
  try { body = await req.json() } catch { return json({ error: 'Body must be JSON' }, 400) }
  const { since, changes } = body ?? {}
  if (!Number.isSafeInteger(since) || since < 0 || !Array.isArray(changes) || changes.length > 100 || !changes.every(validRecord))
    return json({ error: 'Expected { since, changes } with at most 100 valid records' }, 400)

  const day = new Date().toISOString().slice(0, 10)
  const before = await db.batch([
    ...SCHEMA.map(s => db.prepare(s)),
    db.prepare(`INSERT INTO backups (day, id, data) SELECT ?1, id, data FROM records
      WHERE NOT EXISTS (SELECT 1 FROM backups WHERE day = ?1)`).bind(day),
    db.prepare(`DELETE FROM backups WHERE day NOT IN (SELECT DISTINCT day FROM backups ORDER BY day DESC LIMIT ${KEEP_BACKUPS})`),
    db.prepare(`SELECT COALESCE(MAX(seq), 0) AS seq FROM records`),
  ])
  // A device that is ahead of the database was synced with one that no longer exists.
  const reset = since > before.at(-1)!.results[0].seq
  const from = reset ? 0 : since

  const after = await db.batch([
    ...changes.map((r: any) => db.prepare(`INSERT INTO records (id, data, updated_at, seq)
      VALUES (?1, ?2, ?3, (SELECT COALESCE(MAX(seq), 0) + 1 FROM records))
      ON CONFLICT (id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at, seq = excluded.seq
      WHERE excluded.updated_at > records.updated_at`).bind(r.id, JSON.stringify(r), r.updatedAt)),
    db.prepare(`SELECT data, seq FROM records WHERE seq > ?1 ORDER BY seq`).bind(from),
  ])
  const rows = after.at(-1)!.results as { data: string; seq: number }[]
  return json({ seq: rows.at(-1)?.seq ?? from, reset, records: rows.map(r => JSON.parse(r.data)) })
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(req.url)
    // Pasted secrets often end in a line break.
    const key = env.SYNC_KEY?.trim()
    if (!key) return json({ error: 'SYNC_KEY is not set' }, 503)
    if (!(await sameKey(sentKey(req), key))) return json({ error: 'Wrong key' }, 401)

    if (/^\/api\/push(\/|$)/.test(pathname)) {
      await env.DB.batch(SCHEMA.map(s => env.DB.prepare(s)))
      return handlePush(req, env.DB, pathname)
    }
    if (pathname === '/api/sync' && req.method === 'POST') return sync(req, env.DB)
    if (req.method === 'GET' && /^\/api\/backups(\/|$)/.test(pathname)) {
      await env.DB.batch(SCHEMA.map(s => env.DB.prepare(s)))
      const day = pathname.split('/')[3]
      if (!day) {
        const { results } = await env.DB.prepare(`SELECT day, COUNT(*) AS count FROM backups GROUP BY day ORDER BY day DESC`).all()
        return json({ backups: results })
      }
      const { results } = await env.DB.prepare(`SELECT data FROM backups WHERE day = ?1`).bind(day).all<{ data: string }>()
      return results.length ? json({ records: results.map(r => JSON.parse(r.data)) }) : json({ error: 'No such backup' }, 404)
    }
    return json({ error: 'Not found' }, 404)
  },

  async scheduled(_: unknown, env: Env) {
    await env.DB.batch(SCHEMA.map(s => env.DB.prepare(s)))
    await sendDue(env.DB)
  },
}
