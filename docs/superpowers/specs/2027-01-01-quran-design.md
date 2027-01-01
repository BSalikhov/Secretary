# Quran reader: design

**Why.** The owner wants to read the Quran in Arabic and in an official Uzbek translation, by surah or by the 30 parts (pora), and to find the place where they stopped.

**Asked for:** Arabic; Uzbek translation; two tabs at the top of a surah; the 30 parts.
**Agreed on 1 January 2027:** Alouddin Mansur's translation from QuranEnc, as published, in Cyrillic and with its notes; a simple reading plan.
**Added the same day:** the recitation rules in colour, after a photo of a printed tajweed mushaf: its colours, a band over each surah, gold medallions, a key at the end, centred lines; all in the app's own colours and glass.
**Left out:** audio, word-by-word translation, tafsir, rulings, streaks, reminders.

## Texts
See `docs/quran-texts.md` for sources, licences and the comparison. Both originals lie in `public/quran` unchanged, byte for byte, and are read on the device. Their checksums are in the tests.
They are too large for the main bundle (about 0.3 and 0.6 MB compressed), so each is fetched when first needed. The service worker also saves both after the first visit, so they work offline. They are never records.

## Place, progress and plan
- **Place**: the verse at the top of the screen, saved by itself while scrolling. "Continue" returns to it. One record, so it follows the person to other devices.
- **Read up to here**: said by the person, by tapping a verse or at the end of a surah or part. Opening another surah for a moment never moves it. One record for each round and day, as in Books.
- **Saved verses**: a record each.
- **Plan**: a first and last day. Today's amount is what was left this morning over the days that remain: whole parts when at least one a day is needed, otherwise pages of the Madinah mushaf. A skipped day is only spread over the rest.

## Look
The one special element is a *shamsa*, the rosette that opens old Quran manuscripts, drawn with 30 petals: one for each part. Petals fill as parts are read, and saffron marks where the reader is now. Around the verses everything is quiet: an opaque panel, no scenery, Amiri Quran for Arabic, Literata for the translation.
Home: shamsa and Continue, then surahs or parts with a search. Reader: a bar with Arabic, Translation and text size stays at the top. Switching keeps the verse.

## Approaches considered
| Choice | Other ways | Why this one |
|---|---|---|
| Original files, unchanged | 114 or 30 cut-up files | One checksum proves the text; the size is that of a photo |
| Two positions: automatic place, and "read up to here" | One position | Reading Yasin on a Friday must not lose the place in Al-Baqarah |
| Our own drawn verse sign | The font's U+06DD | Looks the same in every browser, and is large enough to tap |
| Words as outlines | Text with coloured ranges (built first) | A browser can't colour the small alef apart from its letter |
