# Books

**Status: approved by the owner on 1 January 2027, with the open book and number keys, and built.**

The owner wants to read many books, but forgets to read, or forgets where they stopped.
So the app answers two questions in seconds: where did I stop, and did I read today?
It is a private bookmark with a memory. It is not a catalogue, a shop or a social network.

## Screens

- **Menu tile**: the book read last, its page, whether it was read today, and an **Update page** button.
- **Reading** (first page): the same book large, with the note on where the person stopped; **Update page**; other books being read; the last seven days; the next book.
- **Update page** (a sheet): the other books as chips, number keys, three likely pages that save in one tap, and an optional note on what is happening there. Every save can be undone.
- **My books**: reading, next (sorted by hand), put aside, finished. **Read again** starts a finished book over and keeps its history.
- **A book**: place, finish date, daily target, notes and quotes with their page, **I finished it**, **Put it aside**, edit.
- **Days**: a calendar of days with reading, and the year's totals.
- **Add a book**: the title is enough. **Start reading** or **Read it later**.
- **Reading reminder**: a page behind the bell, as in Prayer.

On phones the bar has Reading, My books, Days and +. On laptops it is the sidebar.

## Look

A book opened so far that its covers meet: a ring of leaves, beside the prayer dial and the ring of moons.
Turquoise leaves are read, saffron ones were read today, pale ones are left of today's target. The saffron ribbon is the place.
It is the only bold element. Other books have a small copy of it. On short phones the ring shrinks, so that the button stays on screen.

## Rules

- A book is counted in pages, percent or time (audio). Its target uses the same unit.
- A book can be added in the middle, with the page the person is on. Pages before it are not counted as read.
- A page past the end is refused with the reason.
- A note is shown with its own page once the place has moved on.
- Saving the last page asks whether the book is finished. It never finishes a book by itself.
- A page lower than before is accepted, as a correction. A day's amount is never below zero.
- Without a total, the page number is shown with a plain ring and **Add the number of pages**. There is no finish date.
- The target is optional and belongs to a book. Any reading at all makes it a day with reading.
- The finish date uses the last 14 days, days without reading included, or the days since the start if fewer. It needs three days with reading, and is hidden after 14 days without any.
- No streak. Empty days stay empty: no red, no "missed".
- "Did I read today" follows the device's day, as in the planner.

## Records

| Type | Id | Holds |
|---|---|---|
| `book` | random | title, author, unit, total, state (`next`, `reading`, `aside`, `finished`), order, target, place, round, startedOn, finishedOn |
| `reading` | `reading:<book>:<round>:<day>` | from, to |
| `readDay` | `read:<day>` | only that something was read that day |
| `bookNote` | random | book, round, text, quote or not, page |
| `bookReminder` | `book:reminder` | time. On or off belongs to each device |

- The place is the `to` of the latest `reading` of the current round; before the first, it is 0.
- `readDay` exists because the server skips a reminder when one named record exists. It is written with every save. Undoing the day's only reading removes it.
- Two devices on the same day: the newest save wins, which is the latest page.
- Backup, sync and family accounts need no changes. No new server tables.

## Reminder

- `schedule()` adds one reminder a day for 30 days, with `unless: read:<day>`. Its text says the book, the page and the note, so saving a page must send the plan again: both go into `fingerprint()` and into what `startReminders` watches.
- If the server has an old plan, the text can be behind. It still comes only on days without reading.
- At most 390 reminders with everything on (300 for prayers, 60 in Ramadan, 30 for books); the server takes 500.
- A tapped reminder must open Books. `public/push.js` always opens Prayer now, so the message needs an optional address, checked to begin with `#/`, through `worker/reminders.ts`.
- Permission is for the device and shared with Prayer. Prayer reminders and the reading reminder each need their own switch, so turning on one never turns on the other.

## Changes to the existing app

- `src/ui/apps.ts`: an entry with an optional `action` component. A button can't be inside the tile's link, so the menu shows it over the tile.
- Texts in English, Russian and Uzbek.

## Approaches

**Top of the page.** Open book (recommended): belongs with the other two rings and has the number in its middle. Page edges of a closed book: more literal and shorter, but reads like an ordinary progress bar.

**Updating.** Number keys (recommended): exact, familiar, and the likely pages take one tap. A tape to slide: playful and good for a few pages, but slow to stop on an exact page and long after a big session.

**Finding books online.** Not now (recommended). It needs a connection, tells an outside service what each person reads, and typing a title takes seconds. Coverage of Uzbek and Russian books in Open Library is not known: its host is closed to this session, so it was not tested. It can be added later without changing records.

**Link to the planner's goals.** Left out. The planner measures percent, so a "12 books" goal needs rules for both apps. Days shows books finished this year.

**A reading timer.** Left out. It has to be started and stopped, which is more work than one page number.

## What others do

- Goodreads takes pages or percent, and shares progress publicly by default ([help](https://help.goodreads.com/s/article/000001090), [Rubicon](https://www.rubiconline.com/?p=75943)). Without a page count it can't show progress ([thread](https://www.goodreads.com/topic/show/21212411-progress-bar-and-percentage)). Readers complained when updating from the first page was switched off ([thread](https://www.goodreads.com/topic/show/22695204-unable-to-update-my-reading-progress)). So: update from the first screen, private, and useful without a total.
- StoryGraph is liked for its journal and for books not finished ([Book Riot](https://bookriot.com/best-book-tracking-app/)). So: notes with pages, and "put aside" without guilt.
- Bookly is liked for motivation and quotes; people complain about the subscription and a timer that stops when the phone locks ([App Store](https://apps.apple.com/us/app/id1085047737), [Book Riot](https://bookriot.com/bookly-review/)). So: no timer.
- Apple Books counts days in a row and daily minutes ([Apple](https://support.apple.com/guide/books/ibks7c41beea/mac)); some can't keep the goals turned off ([thread](https://discussions-cn-prz.apple.com/thread/256075217)). So: target and reminder are off until chosen.
- Kindle readers describe relief or annoyance when a streak ends ([one](https://www.main-vision.com/richard/blog/reading-streaks/), [another](https://newsletter.galavantmedia.org/archive/someday-we-will-learn-how-to-live/)). So: no streak.

These were read as search summaries, not page by page, and are single opinions. They support the choices; they don't prove them.

## Left to the builder

File and component names, exact wording, limits on input, and the order of work. Checks are those in `CLAUDE.md`, with browser tests at 320px, in dark mode and on a laptop.
