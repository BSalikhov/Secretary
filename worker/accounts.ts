import { loginOf, MAX_NAME } from '../src/lib/login'
import type { DB } from './index'
import { b64, unb64 } from './push'

export interface User { id: string; name: string; role: 'owner' | 'member' }

// The owner exists from the start, and is whoever has the server's SYNC_KEY. Everyone else is invited.
export const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, login TEXT UNIQUE, name TEXT NOT NULL, verifier TEXT, role TEXT NOT NULL, created_at INTEGER NOT NULL)`,
  `INSERT OR IGNORE INTO users (id, name, role, created_at) VALUES ('owner', '', 'owner', 0)`,
  `CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user TEXT NOT NULL, created_at INTEGER NOT NULL)`,
  // With a user, an invitation sets that person's new password.
  `CREATE TABLE IF NOT EXISTS invites (token TEXT PRIMARY KEY, user TEXT, expires_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS attempts (who TEXT PRIMARY KEY, count INTEGER NOT NULL, until INTEGER NOT NULL)`,
]
/** Everything that belongs to a person. */
const OWNED = ['user_records', 'user_backups', 'user_devices', 'sessions', 'invites']
const WEEK = 7 * 864e5
const FREE_ATTEMPTS = 5

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { 'cache-control': 'no-store' } })
const hash = async (s: string) => b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))))
const newToken = () => b64(crypto.getRandomValues(new Uint8Array(32)))

/** The device stretches the password and sends 32 bytes; see src/lib/account.ts. Only their hash is kept. */
function isVerifier(v: unknown): v is string { try { return typeof v === 'string' && v.length < 100 && unb64(v).length === 32 } catch { return false } }
const isName = (n: unknown): n is string => typeof n === 'string' && !!loginOf(n) && n.trim().length <= MAX_NAME

const one = async <T>(db: DB, sql: string, ...v: unknown[]) => (await db.prepare(sql).bind(...v).all<T>()).results[0]
const publicUser = ({ id, name, role }: User): User => ({ id, name, role })

export async function userOfSession(db: DB, token: string): Promise<User | undefined> {
  if (!token) return
  const u = await one<User>(db, `SELECT users.* FROM sessions JOIN users ON users.id = sessions.user WHERE token = ?1`, await hash(token))
  return u && publicUser(u)
}
async function startSession(db: DB, user: User): Promise<Response> {
  const token = newToken()
  await db.prepare(`INSERT INTO sessions (token, user, created_at) VALUES (?1, ?2, ?3)`).bind(await hash(token), user.id, Date.now()).all()
  return json({ token, user: publicUser(user) })
}
/** Sets a password and ends every session made with the old one. */
async function setPassword(db: DB, user: User, verifier: string): Promise<Response> {
  await db.batch([
    db.prepare(`UPDATE users SET verifier = ?2 WHERE id = ?1`).bind(user.id, await hash(verifier)),
    db.prepare(`DELETE FROM sessions WHERE user = ?1`).bind(user.id),
  ])
  return startSession(db, user)
}

async function login(req: Request, db: DB, body: any): Promise<Response> {
  if (!isName(body.name) || !isVerifier(body.verifier)) return json({ error: 'Expected { name, verifier }' }, 400)
  const now = Date.now(), name = loginOf(body.name)
  // By address too, so that a stranger's guesses don't keep the person out.
  const who = `${name}|${req.headers.get('cf-connecting-ip') ?? ''}`
  const before = await one<{ count: number; until: number }>(db, `SELECT count, until FROM attempts WHERE who = ?1`, who)
  if (before && before.until > now) return json({ error: 'Too many attempts', minutes: Math.ceil((before.until - now) / 60_000) }, 429)

  const user = await one<User & { verifier: string | null }>(db, `SELECT * FROM users WHERE login = ?1`, name)
  if (!user?.verifier || user.verifier !== await hash(body.verifier)) {
    const count = (before?.count ?? 0) + 1, extra = count - FREE_ATTEMPTS
    const until = extra < 0 ? 0 : now + Math.min(60, 2 ** extra) * 60_000
    await db.prepare(`INSERT OR REPLACE INTO attempts (who, count, until) VALUES (?1, ?2, ?3)`).bind(who, count, until).all()
    return json({ error: 'Wrong name or password' }, 401)
  }
  await db.prepare(`DELETE FROM attempts WHERE who = ?1`).bind(who).all()
  return startSession(db, user)
}

interface Invite { token: string; user: string | null }
const findInvite = async (db: DB, code: unknown) => typeof code === 'string' && code
  ? one<Invite>(db, `SELECT token, user FROM invites WHERE token = ?1 AND expires_at > ?2`, await hash(code), Date.now()) : undefined
const userById = (db: DB, id: string) => one<User>(db, `SELECT * FROM users WHERE id = ?1`, id)

async function join(db: DB, body: any): Promise<Response> {
  const invite = await findInvite(db, body.invite)
  if (!invite) return json({ error: 'This invitation is used or too old' }, 410)
  if (!isVerifier(body.verifier) || (!invite.user && !isName(body.name))) return json({ error: 'Expected { invite, name, verifier }' }, 400)
  const known = invite.user ? await userById(db, invite.user) : undefined
  if (!known && await one(db, `SELECT 1 FROM users WHERE login = ?1`, loginOf(body.name))) return json({ error: 'This name is taken' }, 409)
  // Of two requests at once, only one gets the row.
  if (!await one(db, `DELETE FROM invites WHERE token = ?1 RETURNING token`, invite.token)) return json({ error: 'This invitation is used or too old' }, 410)
  if (known) return setPassword(db, known, body.verifier)
  const user: User = { id: crypto.randomUUID(), name: body.name.trim(), role: 'member' }
  await db.prepare(`INSERT INTO users (id, login, name, role, created_at) VALUES (?1, ?2, ?3, ?4, ?5)`)
    .bind(user.id, loginOf(user.name), user.name, user.role, Date.now()).all()
  return setPassword(db, user, body.verifier)
}

async function bodyOf(req: Request): Promise<any> { try { return (await req.json()) ?? {} } catch { return {} } }

/** What works before signing in. Undefined if the address is another one. */
export async function handleAuth(req: Request, db: DB, path: string): Promise<Response | undefined> {
  if (req.method !== 'POST') return
  if (path === '/api/auth/login') return login(req, db, await bodyOf(req))
  if (path === '/api/auth/join') return join(db, await bodyOf(req))
  if (path === '/api/auth/invite') {
    const invite = await findInvite(db, (await bodyOf(req)).invite)
    if (!invite) return json({ error: 'This invitation is used or too old' }, 410)
    return json({ name: invite.user ? (await userById(db, invite.user))?.name ?? '' : '' })
  }
}

/** What a signed-in person can do with accounts. `withKey` is the owner using the server's key. */
export async function handleAccount(req: Request, db: DB, path: string, me: User, token: string, withKey: boolean): Promise<Response | undefined> {
  if (path === '/api/account' && req.method === 'GET') {
    const user = publicUser((await userById(db, me.id))!)
    if (me.role !== 'owner') return json({ user })
    const { results } = await db.prepare(`SELECT id, name FROM users WHERE id <> 'owner' ORDER BY rowid`).all()
    return json({ user, people: results })
  }
  if (req.method !== 'POST' || !/^\/api\/(auth|account|people)\//.test(path)) return
  const body = await bodyOf(req)
  if (path === '/api/auth/logout') {
    await db.prepare(`DELETE FROM sessions WHERE token = ?1`).bind(await hash(token)).all()
    return json({ ok: true })
  }
  if (path === '/api/account/password') {
    const user = (await one<User & { verifier: string | null }>(db, `SELECT * FROM users WHERE id = ?1`, me.id))!
    if (!isVerifier(body.verifier) || (!user.name && !isName(body.name))) return json({ error: 'Expected { name, verifier }' }, 400)
    if (user.verifier && !withKey && !(isVerifier(body.current) && user.verifier === await hash(body.current))) return json({ error: 'Wrong password' }, 401)
    if (!user.name) {
      if (await one(db, `SELECT 1 FROM users WHERE login = ?1`, loginOf(body.name))) return json({ error: 'This name is taken' }, 409)
      user.name = body.name.trim()
      await db.prepare(`UPDATE users SET name = ?2, login = ?3 WHERE id = ?1`).bind(user.id, user.name, loginOf(user.name)).all()
    }
    return setPassword(db, user, body.verifier)
  }
  if (!path.startsWith('/api/people/')) return
  if (me.role !== 'owner') return json({ error: 'Only the owner can do this' }, 403)
  if (body.user !== undefined && (typeof body.user !== 'string' || body.user === 'owner' || !await userById(db, body.user))) return json({ error: 'No such person' }, 404)
  if (path === '/api/people/invite') {
    const invite = newToken()
    await db.batch([
      db.prepare(`DELETE FROM invites WHERE expires_at < ?1`).bind(Date.now()),
      db.prepare(`INSERT INTO invites (token, user, expires_at) VALUES (?1, ?2, ?3)`).bind(await hash(invite), body.user ?? null, Date.now() + WEEK),
    ])
    return json({ invite })
  }
  if (path === '/api/people/remove' && body.user) {
    await db.batch([...OWNED.map(t => db.prepare(`DELETE FROM ${t} WHERE user = ?1`).bind(body.user)), db.prepare(`DELETE FROM users WHERE id = ?1`).bind(body.user)])
    return json({ ok: true })
  }
}
