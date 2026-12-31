# Secretary

A personal life planner that installs on a phone or laptop and works offline.
Plan by day, week, month, year and 5 to 10 years, and close each year with a guided review.

Planned next: prayer times and tracking, books, a backend learning roadmap, Fantasy Premier League, money and business.

## Run it

```bash
npm install
npm run dev      # the app only, on http://localhost:5173
npm start        # the app and its server, on http://localhost:8787
```

For `npm start`, first create a file named `.dev.vars` containing `SYNC_KEY=any-test-key`.

## Check it

```bash
npm test         # logic, components and server
npm run e2e      # drives the built app in Chromium (needs Playwright)
```

## Put it online

### A copy without sync

Every push to `main` runs the tests and publishes the app to GitHub Pages (`.github/workflows/pages.yml`):
https://bsalikhov.github.io/Secretary/

Plans there stay on the device. Move them with a backup file.

### With sync

It runs on Cloudflare Workers with a D1 (SQLite) database. You need a free Cloudflare account.

```bash
npx wrangler login
npm run deploy                        # prints the app's address
npx wrangler secret put SYNC_KEY      # choose a long password
```

Open the address on your phone and add it to the home screen. In Settings, enter the same key on each device.

## Your data

- Everything is stored on the device first, then synced. The newest edit of an item wins.
- Settings can save all data to a file and restore it.
- The server also keeps a copy from the start of each day you use the app, for the last 30 of those days.
- Plans are never stored in this repository.

## How it is organised

| Path | What it holds |
|---|---|
| `src/lib` | Dates, records, plans, review and sync. No interface code |
| `src/ui` | Vue components |
| `worker` | The server: `/api/sync` and `/api/backups` |
| `test`, `e2e` | Tests |
| `docs/superpowers` | Design and plan |

A new module adds a record `type`; the server and sync need no change.
