# Roadmap

Updated 1 January 2027. Tick things off here as they are finished.

## Now

The app is live on Cloudflare with sync, deployed by GitHub Actions. The address is in the summary of the latest "Deploy to Cloudflare" run.
Nothing is half finished. The Quran app was published on 2 January 2027. **Waiting for:** the owner to confirm that reminders arrive on their iPhone; real delivery through Apple could not be tested here. **Next:** not chosen yet.

## Done

- [x] Planner: day, week, month, year and 5 to 10 years; goals with steps; unfinished items follow on
- [x] Year review in five steps, ending with next year's goals and first steps in January
- [x] Percentage done for tasks; goals take theirs from their steps
- [x] Optional description; full editing, including moving to any date
- [x] Quick add, swipes, week strip, dark mode, laptop sidebar
- [x] Backup file, daily server backups (30 kept), sync between devices
- [x] Menu of apps as the main page; a back arrow leads to it, and the phone bar has Goals instead of Home
- [x] Sorting the apps in the menu: Edit shows a handle on each tile to drag, or with the arrow keys on it; the order syncs
- [x] Three looks of the menu, chosen beside Edit: list, compact (two in a row on phones) and icons; each device keeps its own
- [x] Sorting open plans by dragging a handle, or with the arrow keys on it; the order syncs
- [x] Languages: English, Russian and Uzbek (the new Latin letters: ö, ğ, ş, ç), chosen in Settings
- [x] Deploys to GitHub Pages (no sync) and Cloudflare (with sync)
- [x] Prayer app: times by city or location, twelve calculation methods, Asr by school, minutes to match a mosque; on time, late, missed; monthly history; prayers to make up. In all three languages
- [x] Make-up calculator for prayers: two dates, which prayers, roughly what share, days to leave out; each period can be changed or removed
- [x] Fasting app: Ramadan as a ring of moons, a calendar to mark fasts, dates corrected by country, fasts to make up with a calculator for each Ramadan
- [x] Fasting reminders in Ramadan: before Fajr, and at sunset in place of the one for Maghrib; none on days marked as missed or left out
- [x] Prayer reminders: when a prayer begins, and near its end if it is not marked; choice of prayers and minutes; a test button; steps for installing on iPhone
- [x] Books: where you stopped and whether you read today, from the menu in two taps; pages, percent or audio time; notes and quotes, finish date, days with reading, a reading reminder
- [x] Fantasy football: what to change in the FPL team before each deadline, with reasons and how sure; team, players, comparison, fixtures, how good the advice was, deadline reminders
- [x] Quran: Arabic with the recitation rules (tajweed) in colour as in the printed mushaf the owner chose, Alouddin Mansur's Uzbek translation with notes, surahs and 30 parts, the place kept by itself, saved verses, a plan to finish
- [x] Accounts for the family: invitation links, name and password, separate data, backups and reminders for each person; new password links and removal by the owner
- [x] Glass design over a scene that follows the time of day; the sky can be chosen in Settings

## Small things offered, not yet decided

- [ ] "New version ready" message with an **Update now** button
- [ ] Turn off the GitHub Pages copy once the owner has moved their plans to the Cloudflare address

## Later ideas for the Quran, not asked for
- Audio, a daily reminder, the Muslim Board's own translation if it gives permission

## Next apps

Each gets its own short design, agreed with the owner before building. These are the first ideas, not final decisions.

### Backend roadmap
- Steps from HTTP and Node to databases, auth, testing and deployment, each with a small project
- This app's own server can be the practice project

### Money
- Holdings, contributions, profit and loss, and why each was bought. Prices are typed in. No buy or sell advice

### Business
- Ideas, checks to run before building, next steps

## Decisions so far

| Decision | Why |
|---|---|
| Vue 3 and TypeScript, built test first | The owner's choice |
| Cloudflare Worker and D1, without a framework | Free, can run on a schedule later; three endpoints don't need one. Reconsider Hono as it grows |
| Local first, server second | Works offline and never waits for the network |
| Accounts by invitation only, with a name and password | The family wanted their own data. No email or outside sign-in service is needed. Replaces "one user, one key" |
| The owner can't see others' data in the app | Privacy inside the family. Whoever runs the database could still read it, as it is not encrypted there |
| A typed dictionary of whole phrases, without a library | Three languages; endings and word order differ, and a missing text fails the build |
| Uzbekistan's prayer times: 15.5° for Fajr and Isha, Hanafi Asr, Maghrib 4 minutes after sunset | Fits a published Tashkent timetable to the minute or one off in midwinter and midsummer. Not from an official statement of the method, so check it against the owner's mosque |
| Isha's second reminder comes before the middle of the night | Its time lasts until Fajr, so a warning before the end would wake people |
| The app sends its reminders to the server 30 days ahead | The server needs to know neither the times nor the language. If the app is not opened for 30 days, reminders stop |
| Fasting is its own tile in the menu | The prayer bar on phones is full, and the menu is the first screen. The two To make up pages link to each other |
| Ramadan dates from a table, each can be corrected | Every device agrees; countries differ by a day, as Uzbekistan did in 2026 |
| A calculated period keeps its dates, not its count | Marked days, repeats and overlaps are never counted twice |
| One record per prayer | Marks made on two devices never replace each other |
| No streak that resets on an unfinished day | One bad day should not feel like starting over |
| Books are typed in, not looked up online | Works offline, tells nobody what is read, and a title takes seconds. Coverage of Uzbek and Russian books in Open Library was not tested |
| No link from books to goals, and no reading timer | Both add work or rules for little. Days shows books finished in the year |
| Football advice from four plain parts, not a learned model | Each number can be explained. Tested on gameweeks 7 to 18: 4.6 points a player, 3.9 by form, 3.0 for a regular starter |
| Fantasy football is shown only to the owner | The owner asked for it |
| FPL's answers are cut down on the device | The free server has too little processor time. A packed answer is the size of a photo |
| Alouddin Mansur's translation, in Cyrillic as published | The best known of those that may be republished. None is called official by a source; the Board's own were not found with permission. See `docs/quran-texts.md` |
| The Quran's place and "read up to here" are two things | Opening Yasin on a Friday must not lose the place in Al-Baqarah |
| Arabic verses are drawn as outlines, not as text | Only so can a small mark have its own colour, and look right in every browser |
| Surah names in Russian are the meanings | That is how the source gives them |
| A menu with only working apps | No "coming soon" tiles |

Design and first plan of the planner: `docs/superpowers/`.
