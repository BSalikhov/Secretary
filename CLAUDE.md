# Secretary

A personal "super app": a menu of small apps in one installable, offline-first PWA. It has a planner, a prayer app, a fasting app, a book tracker, a Quran reader and a helper for Fantasy Premier League (FPL).
Read `docs/ROADMAP.md` for what is done, what is next and what is already decided. Update it when you finish something.

## Commands

```bash
npm install
npm run dev        # app only
npm start          # app and server; needs .dev.vars with SYNC_KEY=any-test-key
npm test           # logic, components and server (Vitest)
npx vue-tsc --noEmit
npm run e2e        # builds, then runs every scenario in e2e/ in Chromium, side by side
```

`e2e` needs Playwright. `SHOTS=/some/existing/folder npm run e2e` also saves screenshots; look at them after any visual change.

## How we work

- Use the superpowers skills for every task: brainstorming, test-driven development, debugging, verification.
- Test first: write a failing test, see it fail for the right reason, then write the code.
- Before pushing, `npm test`, `vue-tsc` and `npm run e2e` must all pass.
- **A push to `main` publishes the app** to Cloudflare and GitHub Pages. Check the runs afterwards.
- The repository is public. Never commit keys, personal details or anyone's plans.
- Interface text is plain English in sentence case. Say what a button does, and use the same word in its message.

## Architecture

- `src/lib` has no interface code. `src/ui` holds Vue 3 components. `worker` is the server.
- Everything saved is a record `{ id, type, updatedAt, deleted? }` in local storage, written with `put()` from `src/lib/store.ts`.
  Backup, restore, undo and sync work on records of any type, so a new app only needs its own `type`.
- Sync: `POST /api/sync` exchanges changed records; the newest `updatedAt` wins. Deleting sets `deleted`, never removes.
- The server creates its own tables. 
- Accounts: `worker/accounts.ts` and `src/lib/account.ts`. Every row on the server belongs to a user, so **every query on `user_records`, `user_backups` and `user_devices` must filter by `user`**. People join only by an invitation from the owner. Whoever has the server's `SYNC_KEY` is the owner.
  The device stretches the password (PBKDF2) and sends only the result; the server keeps a hash of it. Changing `proof()` or `loginOf()` would lock everyone out.
- Signing out empties the device. Anything new that is kept in local storage for a person goes into `PERSONAL` in `src/lib/account.ts`.
- The tables `records`, `backups` and `devices` are from before accounts. They were copied to the owner once and are only kept as a fallback.
- To add an app: a component, a menu tile, and an entry in `src/ui/apps.ts`, with an optional `action`: a button on the tile. `ownerOnly` hides an app from everyone but the owner. The menu has three views (`menuView`, kept on the device); only the list shows `action` and a tile's `.next` line. The menu's order is the `menu` record; a new app comes last. Settings belong to the menu, not to an app.
- Interface text lives in `src/lib/texts/{en,ru,uz}.ts`, never in a component. Use `t` from `src/lib/i18n.ts` (`t.value` in scripts).
  Add each text to all three as a whole phrase; `vue-tsc` fails if one is missing. Records keep keys, never translated words.
- `src/lib/prayer.ts` holds prayer times (the `adhan` library) and marks. Times are shown in the place's time zone, not the device's. Isha lasts until the next day's Fajr.
- `src/lib/makeup.ts` counts prayers to make up: missed marks, typed numbers, and periods from the calculator. A period stores its dates, never its count; each prayer of a day counts once, marks first, then the oldest period. Made-up prayers of periods are counted in one record per device and day, and added together.
- `src/lib/fasting.ts` holds fasts: one record per day, and one number per Ramadan from the calculator. Ramadans come from the table in `ramadans.ts` (Umm al-Qura, tested against `Intl`); a `fastDates` record corrects one. A fast made up pays only for earlier misses.
- `src/lib/books.ts` holds books: a `book`, one `reading` for each book, round and day (`from` and `to`), and a `readDay` that lets the server skip a reminder. The place is the last `to`; a note keeps the place it was written for. Reading again starts a new round. There is no streak, and no day is called missed.
- Football is only for the owner: the tile, its pages and `/api/fpl` are closed to others. `worker/fpl.ts` passes on a fixed list of FPL's public addresses without opening the answers, as the free plan has 10 ms of processor time. `src/lib/fplData.ts` cuts them down on the device; FPL's own names stay in that file. `fplPoints.ts` works out points, `fplTeam.ts` the squad, `fplAdvice.ts` the advice and its track record, `fpl.ts` joins them. The public copy is in Cache Storage (`secretary-fpl`), not in the records. Rules, chips and deadlines come from the data, never from an article.
  FPL shows a team only as it was at the last deadline, so transfers since then are `fplMove` records. Team numbers change every season. The gain of a transfer is the team's, not the gap between two players. Never ask for the FPL password.
- Quran: **never write, correct or translate a verse, a note or a colour**. The texts are published files in `public/quran`, unchanged and with checksums in the tests; sources, licences and every known difference are in `docs/quran-texts.md`. `quranTexts.ts` reads them, `quranMap.ts` has surahs, parts, pages and names, `quran.ts` the records. A verse is its place in the whole, 1 to 6236. Tanzil writes the basmala inside the first verse; `parseArabic` sets it apart.
  The place saves itself while scrolling; "read up to here" moves only when the person says so. The credits to Tanzil, QuranEnc and Quran.ws must stay on screen.
  Arabic verses are drawn by `VerseWords.vue` from outlines (`shapes.json`), so every mark can have its own colour and looks the same in every browser. Changing `arabic.txt` means running both scripts in `scripts/` again. The band, the gold medallions and the key follow the printed mushaf the owner chose; keep their colours in the variables `--rule-*`, `--gold`, `--medal` and `--band`.
- Give no religious rulings: say "left out" or "does not count", without reasons.
- Reminders: `src/lib/reminders.ts` sends 30 days of ready texts to `/api/push`. The worker's job (`worker/reminders.ts`, every minute) sends those that are due, unless the prayer's record exists. `worker/push.ts` does web push encryption, checked against RFC 8291's example. Its plan also covers fasting in Ramadan and is sent again when dates or marks change it (`fastingDays`). `public/push.js` shows them, and a tap opens the reminder's `open` page. Each device turns on prayers, reading and football separately (`secretary.reminderTopics`); signing out turns off all. The push keys are made on first use and kept in the database; a new database means everyone turns reminders on again.
- `src/ui/state.ts` holds shared state: the clock, the address, messages with undo, and `all` (the planner's items).

## Design

Glass over a living scene. Panels (`.sky`, `.lists`, `.page`, the bar, the menu's tiles) are frosted and float over `src/ui/Scene.vue`: a snowy mountain over a meadow with pines and a cabin.
The scene is the one bold element, and it means something: its sky follows the real prayer times (`src/lib/scene.ts`), and the five lanterns on the trail light up as today's prayers are prayed, and all five raise a flag on the summit. Keep everything on the panels quiet.
There are four skies, `data-phase` on `<html>`: dawn, day, dusk and night. Night is the dark set. Colours are variables at the top of `src/styles.css`: never write a colour in a component or a rule, or it will fail in one of the skies. The pairs of colours in `src/lib/clubs.ts` are data, and no text stands on them. Saffron always means "now".
Blur only on panels. Glass inside glass is a plain veil (`--surface`); sticky parts that cover text use `--solid`. Text on glass needs a contrast of 4.5 in every sky.
Literata for headings and numbers, Commissioner for text; both have Cyrillic and the new Uzbek letters.
Dials, rings and leaves draw with `--track`, `--gap`, `--leaf` and the marks' colours, so they work on any glass.
Patterns in use: edit in a sheet, + adds from anywhere, swipe right for done and left to postpone, drag the handle to sort (`useSort`; `grid` for the menu, where the handles show after Edit), undo after every destructive action.
Touch targets are at least 40px, and nothing may scroll sideways at 320px.

## Traps

- Verses of Arabic share lines, so never read the place back after the app itself has scrolled: it would creep up the page.
- WebKit on Linux puts stacked Arabic marks at the wrong height in any font. That is one reason why verses are drawn as outlines.
- A grid without `minmax(0, 1fr)` is stretched by one long line of text, and the whole page with it.
- The book sheet opens inside the menu, so rules for the menu's own header need `.home > header`.
- iPhones have web push only in the installed app, and show the permission question only straight from a tap: call `requestPermission` before any `await`.
- Playwright's default headless browser denies notifications; the browser tests use `channel: 'chromium'`.
- To run the scheduled job locally: `npx wrangler dev --test-scheduled`, then open `/cdn-cgi/handler/scheduled`.
- Uzbek uses the letters of the 2026 law (ö, ğ, ş, ç), not oʻ, gʻ, sh, ch. Browsers have no Uzbek Latin month names, so ours are in `uz.ts`.
- Don't name a variable `t` in a component: it hides the texts.
- TypeScript stays on 6.x: `vue-tsc` does not run on 7.
- Vue ignores a click whose time equals the moment its button appeared. In browser tests use `clock.install`, not `setFixedTime`.
- `test/fplSample.ts` is a made-up FPL league for all tests. `FPL_URL` points the worker at another address, as `e2e/fantasy.mjs` does.
- A prop's default can't refer to another prop; use a `computed`.
- After an update, an installed app shows the old version once more while the new one downloads.
- GitHub Pages has no server. That build sets `VITE_NO_SERVER` and `BASE_URL`.
- Each web address has its own local data. Moving to another address needs a backup file.
