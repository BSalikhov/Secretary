# Fantasy football Implementation Plan

> **For agentic workers:** the owner approved the design with layout A and asked for it to be built and published; executed natively with superpowers:test-driven-development.

**Goal:** Before each deadline, say what to change in the person's FPL team, why, and how sure it is.
**Architecture:** the worker passes FPL's packed answers on; the device cuts them down (`fplData.ts`), works out points (`fplPoints.ts`), rebuilds the squad (`fplTeam.ts`) and advises (`fplAdvice.ts`). `fpl.ts` joins them for the components named `Fpl*.vue`.
**Spec:** `docs/superpowers/specs/2027-01-01-fantasy-football-design.md`

## Global constraints
Those of `CLAUDE.md`: three languages, colours only from variables (clubs' pairs are data), contrast 4.5 in four skies, 40px targets, 320px without sideways scrolling, undo.

## Review focus
1. The gameweek before was a Free Hit: the real team and bank are those of the week before it.
2. A new season: team numbers and players change, so the old number, moves and saved weeks are not used.
3. FPL answers 200 with a sentence instead of data while it updates: the saved copy stays.
4. A club with no match, or with two: points are none, or both added, and a missing week is not "did not start".
5. A ticked transfer, then a second one that needs its money; then undo of the first.

## Tasks
- [x] **1. Server** `worker/fpl.ts`, `test/fplServer.test.ts`: `handleFpl(req, path, base)`; a fixed list of addresses, signed in only, 404 stays 404, any other failure is 502.
- [x] **2. Data and points** `src/lib/fplData.ts`, `src/lib/fplPoints.ts`, `test/fplPoints.test.ts`, with the made-up league `test/fplSample.ts`: `cutPlayers`, `cutFixtures`, `cutWeek`, `chanceOf`, `model(league, before).of(id, gw)`.
- [x] **3. Team** `src/lib/fplTeam.ts`, `test/fplTeam.test.ts`: `cutTeam`, `squadOf`, `freeTransfers`, selling prices, moves.
- [x] **4. Advice** `src/lib/fplAdvice.ts`, `test/fplAdvice.test.ts`: `bestEleven`, `advise`, `trackRecord`.
- [x] **5. State and reminders** `src/lib/fpl.ts`, `src/lib/reminders.ts`, `test/fpl.test.ts`, `test/reminders.test.ts`: loading, saved copy, records, the topic `football`.
- [x] **6. Screens** `Fpl*.vue`, texts, `test/FplApp.test.ts`.
- [x] **7. Browser scenario** `e2e/fantasy.mjs`, contrast, docs, publishing, and a check after deploying that FPL answers the real server.
