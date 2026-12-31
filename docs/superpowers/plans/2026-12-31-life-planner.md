# Life planner implementation plan

**Goal:** the planner module in the spec, usable on 31 December 2026.
**Spec:** `docs/superpowers/specs/2026-12-31-life-planner-design.md`
**Execution:** inline, one session.

## Review focus (each has a test)
1. ISO weeks across the year boundary: 1 Jan 2027 is in 2026-W53.
2. An edit made while a sync is in flight must stay queued.
3. An older edit from another device must not overwrite a newer one.
4. A damaged or foreign backup file must be refused without touching data.
5. The server database is replaced: the device must upload everything again.

## Tasks
- [x] 1. `src/lib/dates.ts`: `keyOf`, `shift`, `rangeOf`, `label`, `elapsed`. Test: `test/dates.test.ts`
- [x] 2. `src/lib/store.ts`, `src/lib/items.ts`: records, undo, `visible`, `carry`, backup and restore. Test: `test/store.test.ts`
- [x] 3. `worker/index.ts`, `src/lib/sync.ts`: `POST /api/sync`, `GET /api/backups[/day]`. Test: `test/sync.test.ts` (real SQLite)
- [x] 4. `src/ui/*`: Today, Plan, Review, Settings, quick add. Tests: `test/ItemList`, `pages`, `ReviewPage`, `App`
- [x] 5. Installable and offline; `e2e/run.mjs` drives the built app against the real worker
