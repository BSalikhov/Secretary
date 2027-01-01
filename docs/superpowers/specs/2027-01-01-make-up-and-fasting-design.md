# Make-up calculator and fasting

The owner asked for a calculator of skipped prayers between two dates, the same for fasts, and a fasting tracker.
They asked for it to be designed and published without waiting, so the choices below are the builder's.

## Calculator for prayers

- To make up has a **Calculate by dates** button. Two dates give a result; which prayers, what share, and days to leave out are optional.
- Each period is its own record (`prayerPeriod`). Its count is worked out from the dates every time, never stored.
  A prayer on a day counts once: marks come first, then the oldest period. So marked days, repeats and overlaps are not counted twice.
- The same dates can be added twice with different prayers, for "Fajr always, the others half the time".
- Numbers typed by hand can't be compared with dates, so the calculator offers to replace them.
- Prayers made up from periods are counted per device and day (`prayerMadeUp`), and added together. Two devices never overwrite each other.
- The last day can be yesterday at the latest: today's prayers can still be prayed.

## Fasting

- Its own tile in the menu. The prayer app's phone bar is full, and the menu is the first thing on screen. To make up links to it.
- Ramadans come from a table of the Umm al-Qura calendar, 1920 to 2077, so that every device agrees. A test compares it with `Intl`.
  Countries differ by a day, so each Ramadan's first day and length can be corrected.
- One record per day (`fast`): fasted, missed, left out; on other days, made up or voluntary.
- One record per Ramadan for the number missed (`fastMissed`). The calculator fills these in, so adding a Ramadan twice changes nothing.
  The number is the total up to a day; days marked as fasted or left out lower its limit.
- A fast made up is a day, so it is marked on one. It pays only for what was missed before it.
- No rulings: "left out" has no reason attached, and the person decides.

## Look

The prayer dial's counterpart is a ring of moons, one for each day of Ramadan, in the phase the moon has that day. Each takes the colour of its mark.
Everything around it stays quiet.

## Other ways considered

- Storing a calculated number in "missed before": simplest, but it can't be seen, removed or protected from counting twice.
- Fasting inside the prayer app: fewer tiles, but a fifth item in the bar or a hidden link.
- Asking `Intl` for the Hijri date on the device: less code, but old browsers could disagree with each other about what is owed.
