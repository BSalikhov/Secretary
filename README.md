# Secretary

Several personal apps in one, for a phone or laptop. It installs and works offline.

**Planner**, the first app: plan by day, week, month, year and 5 to 10 years, and close each year with a guided review.

**Prayer**, the second: today's times calculated on the device, one tap to mark each prayer, a monthly history, prayers to make up with a calculator by dates, and reminders that arrive while the app is closed.

**Fasting**, the third: Ramadan as a ring of moons, a calendar to mark each day, and fasts to make up with a calculator by dates.

Planned apps: books, a backend learning roadmap, Fantasy Premier League, money and business.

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

It runs on Cloudflare Workers with a D1 (SQLite) database, on a free account.
Every push to `main` deploys it (`.github/workflows/cloudflare.yml`) once these repository secrets exist:

| Secret | Value |
|---|---|
| `CLOUDFLARE_ACCOUNT_ID` | In the Cloudflare dashboard, search for "Copy account ID" |
| `CLOUDFLARE_API_TOKEN` | An account API token from "Edit Cloudflare Workers", plus D1 write access |
| `SYNC_KEY` | The owner's master key: a password you choose, 16 characters or more |

The run's summary shows the app's address. To deploy by hand instead: `npx wrangler login`, `npm run deploy`, `npx wrangler secret put SYNC_KEY`.

Open the address on your phone and add it to the home screen. Open **Sign in**, connect once with the `SYNC_KEY`, and choose a name and password. Then invite your family from the same page: each person gets their own data.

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
| `worker` | The server: `/api/sync`, `/api/backups`, `/api/push`, and the job that sends reminders |
| `test`, `e2e` | Tests |
| `docs/superpowers` | Design and plan |

To add an app, write its component and menu tile, then list it in `src/ui/apps.ts`.
Give its records their own `type`; storage, backup, sync and the server need no change.
