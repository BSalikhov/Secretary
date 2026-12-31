# Roadmap

Updated 31 December 2026. Tick things off here as they are finished.

## Now

The app is live on Cloudflare with sync, deployed by GitHub Actions. The address is in the summary of the latest "Deploy to Cloudflare" run.
Nothing is half finished. **Next: prayer reminders** (suggested, not yet confirmed by the owner).

## Done

- [x] Planner: day, week, month, year and 5 to 10 years; goals with steps; unfinished items follow on
- [x] Year review in five steps, ending with next year's goals and first steps in January
- [x] Percentage done for tasks; goals take theirs from their steps
- [x] Optional description; full editing, including moving to any date
- [x] Quick add, swipes, week strip, dark mode, laptop sidebar
- [x] Backup file, daily server backups (30 kept), sync between devices
- [x] Menu of apps as the main page; a back arrow leads to it, and the phone bar has Goals instead of Home
- [x] Sorting open plans by dragging a handle, or with the arrow keys on it; the order syncs
- [x] Languages: English, Russian and Uzbek (the new Latin letters: ö, ğ, ş, ç), chosen in Settings
- [x] Deploys to GitHub Pages (no sync) and Cloudflare (with sync)
- [x] Prayer app: times by city or location, twelve calculation methods, Asr by school, minutes to match a mosque; on time, late, missed; monthly history; prayers to make up. In all three languages

## Small things offered, not yet decided

- [ ] "New version ready" message with an **Update now** button
- [ ] Turn off the GitHub Pages copy once the owner has moved their plans to the Cloudflare address

## Next apps

Each gets its own short design, agreed with the owner before building. These are the first ideas, not final decisions.

### Prayer reminders
- A notification when a prayer's time begins, and optionally before it ends if it is not marked. Needs web push from the server on a schedule (a Worker cron trigger)
- The server doesn't know the times: the app could send it the coming days' times, or it could calculate them with the same library
- On iPhone the app must be on the home screen. To ask: phone type, which prayers, how long before

### Books
- Reading list, current page, notes, a daily page target; show the current book on its menu tile

### Backend roadmap
- Steps from HTTP and Node to databases, auth, testing and deployment, each with a small project
- This app's own server can be the practice project

### Fantasy Premier League
- Load the squad by team ID; rank players by form, fixtures, minutes and price; suggest transfers and a captain with reasons
- Data comes from `fantasy.premierleague.com/api`. Browsers can't read it from another site, so the server must fetch and cache it
- A Claude cloud session needs that host allowed before it can test against real data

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
| One user, one key | Personal app; accounts would add work and risk |
| A typed dictionary of whole phrases, without a library | Three languages; endings and word order differ, and a missing text fails the build |
| Uzbekistan's prayer times: 15.5° for Fajr and Isha, Hanafi Asr, Maghrib 4 minutes after sunset | Fits a published Tashkent timetable to the minute or one off in midwinter and midsummer. Not from an official statement of the method, so check it against the owner's mosque |
| One record per prayer | Marks made on two devices never replace each other |
| No streak that resets on an unfinished day | One bad day should not feel like starting over |
| A menu with only working apps | No "coming soon" tiles |

Design and first plan of the planner: `docs/superpowers/`.
