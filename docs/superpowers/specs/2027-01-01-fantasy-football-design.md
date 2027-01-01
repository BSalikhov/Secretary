# Fantasy football

Status: approved by the owner with layout A, and built. Later the owner asked to show it only to their own account.

The owner plays Fantasy Premier League (FPL) and finds it hard to compare players and improve the team for the next gameweek.
The app answers one question before each deadline, in a few minutes: **what should I change in my team this week, and why?**

## Goals, and what it is not

- A short list of changes in order of worth, each with plain reasons and how sure we are.
- It says when a choice is a coin toss, and when it is best to change nothing.
- Not a promise, not a table of statistics, not live scores or leagues. It can't make transfers in FPL.
- It would fail if the person had to study it, or trusted it more than it deserves.

## Facts checked on 1 January 2027

From the real data at `fantasy.premierleague.com/api`:

| Question | Answer |
|---|---|
| Without signing in | Players, prices, news, fixtures, each finished gameweek's numbers; a team's picks at past deadlines, its past transfers with prices, chips played, money in the bank |
| Not without signing in | The team after transfers made since the last deadline. Picks of the coming gameweek answer 404, `my-team` answers 403 |
| Other websites | No permission header is sent, so browsers can't read it. Our server must fetch it |
| Sizes, unpacked and packed | `bootstrap-static` 1.9 MB, 190 KB. `fixtures` 530 KB, 48 KB. `event/{n}/live` 0.5 MB, 16 KB |
| Rules this season | At most 3 players from a club; 5 saved free transfers; 4 points for an extra one; half of a price rise is kept when selling; a goal by a goalkeeper is 10 points |
| Chips | Two sets of four. The first ends with gameweek 19, the second with gameweek 38. One per gameweek |
| Deadlines | In the data, in UTC. Gameweek 19's is 1 January 18:30 UTC, though articles say 2 January. **Always use the data, never an article** |

Rules come from the data where it has them (`game_config`, `chips`), so a new season needs no change in code.

## What other tools teach

Review pages could not be opened from here, so this comes from search summaries of them, not from reading every review.

- Fantasy Football Hub: liked for being easy to use. Complaints: lost teams, being signed out, surprise renewals, predictions far off, and no help with chips ([Trustpilot](https://www.trustpilot.com/review/fantasyfootballhub.co.uk)).
- Fantasy Football Scout is valued for news, FPL Review for expected points, LiveFPL for planning and prices. People use two or three together ([comparison by a competitor](https://onsidearena.com/best-fpl-app), [guide](https://fpltips.com/best-fpl-tools/)).
- New in the official game this season: live ranks, a price predictor and a squad helper. Chips and saved transfers did not change ([Flashscore](https://www.flashscore.com/news/soccer-premier-league-fantasy-premier-league-2026-27-all-rule-changes-and-new-features/KGmq7ts1/), [GiveMeSport](https://www.givemesport.com/fantasy-premier-league-2026-27-changes/)).

So: one short answer, never lose the team, help with chips, and show how often the advice was right.

## Screens

Phone bar: **This week, My team, Players, Fixtures**. Same four in the sidebar on a laptop.

1. **First visit.** Paste the link of the Points page, or type the team number. Three steps show where it is. "We never ask for your FPL password." A sample team can be opened first.
2. **This week.** Deadline in local time with the time left, and the points the team should score. Then:
   - *Worth doing*: transfers, a chip that is about to end, a player who won't play.
   - *Close calls*: captain and line-up when little separates them.
   - Each row opens its reasons. Its circle is ticked once it is done in FPL. The team changes at once, with undo.
   - *Is this still your team?* says what FPL can't show us, with **Add a transfer** and **Open FPL**.
   - Nothing worth doing: "Keep your team. Save the transfer."
3. **A transfer.** Reasons for and one against, how sure, the two side by side, money left, other good choices, **I made this transfer**.
4. **My team.** The pitch and bench; tap a player for the details. Players to watch, money, free transfers.
5. **Players.** Search, position, points expected in 5 gameweeks. Tick two to compare.
6. **Fixtures.** 20 clubs, 5 gameweeks, for attackers or for defenders. Opponent and home or away are always in words.
7. **How good is this advice?** Past gameweeks replayed, and the person's own decisions after each one.

### Choice for the owner: A was chosen

- **A. Advice first (recommended).** The dial on top, the first changes visible at once. The pitch has its own page.
- **B. Pitch first.** Closer to the FPL app, but on a phone the advice starts below the first screen.

On a laptop both show the advice and the pitch side by side.

## Look

Redesigned on 1 January 2027 for the glass design (`2027-01-02-glass-design.md`). The mountain scene stays the one bold element, and its lanterns stay with prayer. This app adds nothing to the scene and is quiet on its panels.

- **The dial.** The ring is the time from the last deadline to the next one, with a saffron marker for now. Inside is the team seen from above: a dot for each player, larger when more points are expected.
- **The pitch.** Each player is a small dial of their own: the ring fills with the points expected, and the number stands inside. Each mown stripe holds one line of the team.
- **Colours**: turquoise for many points, periwinkle for fewer, rose with "!" for a problem. The captain has a dark "C", the vice-captain a light "V". Saffron is not used for the captain, because it always means "now".
- **Clubs** are three letters on a plain veil, with a stripe of two colours under them. No text stands on a club colour. These pairs are data about clubs, kept in `src/lib`, and the only colours outside the variables at the top of `src/styles.css`. No logos, kits or photos.
- **Fixtures** are veils of turquoise and rose, mixed from the variables, so they work in all four skies.
- The chosen one of several is a dark pill. Panels, sheets, rows, facts and buttons are the app's own.

Checked on the prototype at 390px: 1256 texts on 8 screens in four skies, measured against the pixels behind them. All reach 4.5 but one, at 4.37: the app's existing lead text where the moon glows through the panel. Nothing scrolls sideways at 320px.
Opponents' names on the stripes use `--ink`; `--muted` was too faint there. A message appears at the top while the Compare button is on screen, or it would cover it.

## How points are worked out

Points expected for one player in one match, from this season's numbers:

- **Playing**: share of starts and minutes in the last 5 matches, times FPL's chance of playing. A date in the news ("Expected back 16 Jan") sets the weeks missed.
- **Goals and assists**: expected goals and assists per 90 minutes, times how much the opponent concedes, and home or away. Players with few minutes are pulled towards the average of their position.
- **Clean sheet and goals let in**: what the opponent should score.
- **Bonus, tackles and saves**: the player's own average.

These four parts are what the person sees. FPL's own `ep_next` is not used: in this data it equals form times the chance of playing.

A plan (none, one or two transfers) is the best eleven plus captain over 5 gameweeks, and a tenth of the bench; of a goalkeeper on the bench a fiftieth. What is shown is the team's gain, not the gap between the two players, as someone from the bench would have played. It must fit the money, the position and three per club.
A transfer is advised only if it brings at least 2 points over 5 gameweeks for a free one. One that costs 4 points must bring at least 8.
A chip is advised when it is about to end unused. Bench Boost is the sum of the bench, Triple Captain the captain once more. Wildcard and Free Hit get only a warning that they end.
With Bench Boost chosen, line-up advice is not shown.

### Tested on gameweeks 7 to 18

Only what was known before each gameweek was used. Regular starters: 3 or more starts in the last 5.

| | Points per player |
|---|---|
| The 30 best by this method | **4.6** |
| The same without fixtures | 4.3 |
| The 30 in best form (last 4) | 3.9 |
| All regular starters | 3.0 |

| Gap between two players | The higher one scored more (ties left out) |
|---|---|
| under 0.8 | 55% |
| 0.8 to 1.5 | 63% |
| 1.5 to 2.5 | 70% |
| over 2.5 | 79% |

- Captain: 7.0 points on average, against 6.9 for Haaland every week. The app must say that it helps little here.
- Limits of the test: 12 gameweeks; today's clubs and positions; injuries known at the time are not in the old data. The app works these numbers out again as the season goes on, and words its sureness from them.

## Data and server

- `GET /api/fpl/{players|fixtures|gameweek/n|team/id|history/id|transfers/id|picks/id/n}`. A fixed list, numbers only, signed-in people only. It must not become an open proxy.
- **The server passes the packed answer on without opening it; the phone cuts it down.** Cloudflare's free plan allows [10 ms of processor time](https://developers.cloudflare.com/workers/platform/limits/) per request. Reading and cutting the big file took 7 to 10 ms on a fast machine, before unpacking. That is too close. 190 KB is one photo.
- One shared copy: Cloudflare's cache on the outgoing request (`cf.cacheTtl`), 15 minutes for players, a week for finished gameweeks. It works on the `workers.dev` address: after the first deploy, the first request was a MISS and the second a HIT. Each deploy checks this again. FPL's own cache holds each answer for 5 minutes in any case.
- The phone asks for players at most every 30 minutes and for a finished gameweek once. It keeps the cut-down copy outside `secretary.data`, so that backups stay small, and it works offline with "Updated at 14:20".
- FPL closes its data while it updates. Any answer but 200 keeps the saved copy: "FPL is updating. This is from 14:20."
- On the GitHub Pages copy there is no server, so the app says so, as sync does.

Cases to get right:

- After a Free Hit, the real team is the one from the gameweek before.
- Buying prices come from the transfers; for players from the start, the season's first price. Free Hit transfers don't count.
- Free transfers are counted from the history. The person can correct the number.
- Blank and double gameweeks: count every match of the gameweek, which may be none or two.
- Transfers ticked here are dropped once FPL shows the team of that gameweek.

## Records

| Type | One per | Holds |
|---|---|---|
| `fplTeam` | person | team number, corrected free transfers |
| `fplMove` | gameweek and player sold | bought, prices |
| `fplChoice` | gameweek | captain, line-up, chip |
| `fplAdvice` | gameweek | the last advice before the deadline, to compare later |
| `fplReminders` | person | evening before, 2 hours before |

They sync, back up and undo as all records do. The copy of public data is not a record. The saved team goes into `PERSONAL`, so signing out removes it.

## Reminders

Two: at 20:00 the evening before, and 2 hours before. They join the 30-day plan in `src/lib/reminders.ts` and are sent again when a deadline moves. The server needs no change.
They are a third topic beside prayers and reading (`secretary.reminderTopics`), so each is turned on by itself. A tap opens This week (`open`).

## Other ways considered

- Cutting the data on the server: a smaller download, but it risks the processor limit.
- A scheduled job that prepares everything: the same limit, and work on days when nobody looks.
- Signing in to FPL to see the current team: needs the password. Never.
- A learned model: perhaps a little better, but nobody could explain its answers.

## Left to the builder

File names, storage for the public copy, wording in Russian and Uzbek, and exact limits after testing. Plan next, then test first.
