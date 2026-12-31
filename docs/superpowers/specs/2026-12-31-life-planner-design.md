# Secretary: life planner (first module)

**Why.** One person forgets plans, prayers, books and next steps. One app should show what today needs.
The planner comes first because it is needed for closing 2026 and planning 2027.
Prayer, books, backend roadmap, FPL, money and business follow as separate modules on the same storage and sync.

## Goals
- Plans at five horizons: day, week, month, year, 5-10 years. An item can serve a bigger one.
- Unfinished items stay visible in the current period until done or let go.
- Year review: what happened, how each area of life went, questions, next year's goals with a first step in January, a summary to copy.
- Works offline. Syncs between devices through a small server.
- Backup: a file the user keeps, plus daily server snapshots that can be restored in the app.

Not in this module: reminders, prayer times, multiple users, recurring tasks, calendar integration.
Failure would be: losing what was written, or needing the network to write.

## Approaches
1. **Local-first app plus small server (chosen by the user, with backup).** Instant and offline; needs a free hosting account.
2. Phone only. Simpler, but no sync, no reminders later, no live FPL data.
3. Ordinary server app. Simplest data model, but useless offline.

## Decisions (builder's calls)
- Vue 3 + TypeScript + Vite (the user's choice), built test first; one Cloudflare Worker serves the app and `/api`; D1 (SQLite) stores data.
- Everything is a record `{id, type, updatedAt, deleted?}`. Newest `updatedAt` wins. Later modules add types, not tables.
- Interface patterns from popular planners: quick add from anywhere (+ or N), tap to edit in a sheet, swipe right for done and left to postpone, week strip, sidebar on wide screens.
- The main page is a menu of apps (`src/ui/apps.ts`); the planner is the first. Settings belong to the menu, since sync and backup cover every app.
- One user, one secret `SYNC_KEY`. No accounts.
- A snapshot is taken before the first sync of each UTC day; the newest 30 are kept.
- Restoring replaces current data, can be undone, and syncs like any other edit.
- Weeks are ISO weeks (Monday start). Review defaults to the current year in December, else last year.
