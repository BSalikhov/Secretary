import type { DB } from '../worker/index'

// Loaded this way because the bundler for browser-like tests can't import it.
const { DatabaseSync } = process.getBuiltinModule('node:sqlite')

/** D1's interface over Node's built-in SQLite. */
export function d1(): DB {
  const db = new DatabaseSync(':memory:')
  const stmt = (sql: string, args: any[] = []): any => ({
    bind: (...v: any[]) => stmt(sql, v),
    all: async () => ({ results: db.prepare(sql).all(...args) }),
  })
  return {
    prepare: s => stmt(s),
    batch: async s => {
      db.exec('BEGIN')
      try { const out = []; for (const x of s) out.push(await x.all<any>()); db.exec('COMMIT'); return out }
      catch (e) { db.exec('ROLLBACK'); throw e }
    },
  }
}
