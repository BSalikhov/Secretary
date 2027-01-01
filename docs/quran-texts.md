# The texts of the Quran app

All files are in `public/quran`. Checksums and structure are tested in `test/quranTexts.test.ts`. Read on 1 January 2027.
Never edit them, and never write or correct a verse, a translation or a colour by hand or with a model.

| File | What | From | Licence |
|---|---|---|---|
| `arabic.txt` | Tanzil Quran Text, Uthmani, version 1.1, with pause, sajdah and quarter signs | tanzil.net/download | CC BY 3.0, verbatim only; name the source and link to it |
| `uzbek.txt` | Alouddin Mansur's translation, version 1.0.1, with 527 notes | quranenc.com/downloads/csv/uzbek_mansour_v1.0.1-csv.1.csv | May be republished unchanged, with the source and version; keep it up to date |
| `tajweed.txt` | Which letters have a colour | `@quran.ws/tajweed-schemes` 0.6.0, scheme `dar-al-maarifa-tahfeez`, through `scripts/quran-tajweed.py` | CC BY 4.0, with credit and changes named |
| `shapes.json` | The outline of every word of `arabic.txt` | The font Amiri Quran 1.003, through `scripts/quran-shapes.py` | SIL Open Font License |

`test/quran-data.xml` is Tanzil's metadata (CC BY). Surah names are QuranEnc's; Uzbek ones were turned into the new Latin letters by rule, and two Latin letters inside a Russian name were corrected.
The font is Amiri Quran (SIL Open Font License).

**To update the translation:** look at quranenc.com/check/uzbek_mansour/v1.0.1-csv.1, download the new file, read the differences, then change the checksum and the version in the texts.

## Which translation is official
No source read calls one Uzbek translation "the official one". The Muslim Board's site lists several (muslim.uz, post 31168, 14 August 2018).
- *Tafsiri irfon* by Usmonxon Alimov, mufti and chairman of the Board until 2021 (post 25748), and the translation by Abdulaziz Mansur, its deputy chairman (post 36785), are closest to the Board. Neither was found as a data file or with permission to republish.
- Muhammad Sodiq Muhammad Yusuf: on Tanzil, for non-commercial use only. Quran.com's terms forbid keeping its copy in a public repository.
- Alouddin Mansur and Rowwad Translation Center: on QuranEnc, which allows republishing.

The owner chose Alouddin Mansur. The app must not call it official. To offer another one, the rights holder has to agree.

## Arabic compared with a second edition
Compared with the King Fahd Complex's own text (UthmanicHafs 3.0, 2026, through `@quran.ws/text` 1.0.0): 77,425 words. Quran.com's text was not used for this, as its signs match Tanzil's in every count, so it is probably the same text.
The two write some signs with other characters (the final ya, the sukun, staggered tanween, the hamza with a long alef). With these aligned, **every letter and vowel is the same, except for the spelling signs of five words and one space**:

| Verse | Tanzil | King Fahd 3.0 |
|---|---|---|
| 2:72, word 4 | hamza as a mark with its own sukun | hamza as a letter |
| 12:11, word 6 | sign U+06EB over the mim | sign U+06EC over the mim |
| 17:7, word 12 | small waw and maddah written | not written |
| 35:43, word 9 | hamza on the ya | ya with a hamza mark |
| 56:23, word 2 | hamza on the waw | hamza under the waw |
| 15:7, words 1 and 2 | written apart | written together |

The 30 parts start at the same verses. 23 of the 604 pages begin a few verses apart, as the new King Fahd edition was laid out again; the plan uses Tanzil's pages.
**Pause signs** are an editor's advice, and the two editions place or choose them differently in 326 verses:
2: 25, 57, 61, 81, 95, 103, 105, 112, 120, 126, 129, 133, 138, 145, 147, 159, 160, 162, 170, 174, 184, 195, 197, 203, 205, 206, 207, 216, 217, 219, 222, 224, 232, 246, 261, 262, 280, 282; 3: 7, 12, 13, 15, 31, 49, 51, 76, 78, 80, 93, 95, 107, 114, 116, 144, 151, 154, 162, 167, 176, 177, 178, 194, 195, 197, 199; 4: 32, 60, 102, 140, 141, 152; 5: 3, 4, 9, 13, 24, 39, 53, 93, 95, 103, 106, 119; 6: 3, 5, 21, 25, 32, 51, 54, 56, 74, 80, 119, 128, 135, 144, 151, 152; 7: 27, 30, 34, 35, 54, 65, 70, 73, 85, 141, 157, 163, 164, 167, 169, 172; 8: 17, 31, 42, 43, 50, 52, 53, 54, 70, 75; 9: 2, 3, 12, 25, 30, 53, 67, 79, 99, 101; 10: 13, 15, 22, 49, 54, 81; 11: 31, 37, 64, 66, 84; 12: 40, 64, 109; 13: 8, 14, 17, 25, 27, 35; 14: 9, 22, 47; 15: 13, 60; 16: 5, 11, 12, 13, 14, 17, 24, 25, 28, 32, 38, 43, 51, 55, 57, 61, 62, 64, 67, 69, 76, 78, 79, 80, 94, 96, 101, 125; 17: 8, 44, 69, 82, 83; 18: 86, 91; 19: 10, 34, 38; 20: 12, 54, 128; 21: 10, 24, 30, 42, 67, 74; 22: 30, 32, 40, 44, 59, 60, 63, 64, 65, 70, 72, 74, 76; 23: 23, 27, 32, 44, 62; 24: 6, 8, 22, 30, 35, 37; 25: 7, 44, 59; 26: 59, 139, 158; 27: 34, 36, 52; 28: 29, 31, 35, 37, 71, 72, 80; 29: 10, 33, 41, 50, 53, 66; 30: 54; 31: 27, 28, 29; 32: 26, 27; 33: 1, 32; 34: 22, 33; 35: 5, 13; 36: 19, 35, 68, 73; 37: 42, 138; 38: 8, 30, 44, 59, 76; 39: 7, 8, 20, 33, 75; 40: 7, 12, 46, 56; 41: 21, 28, 40, 44, 45; 42: 11, 36; 43: 51; 44: 37; 46: 8, 10, 33; 47: 2, 4, 10, 20, 25; 48: 9; 57: 4, 8, 12, 13, 27, 29; 58: 8, 18; 60: 1, 10, 12; 64: 6; 65: 6, 12; 67: 23; 68: 39; 69: 7; 71: 4, 28; 73: 20; 74: 31; 84: 15; 89: 21

## Colours
The places were counted in the King Fahd text. Each word was matched with Tanzil's letter by letter; the script stops on any other difference.
- One mark has no counterpart and stays black: 35:43, word 9.
- In 10:51 and 10:91 the source colours the whole word; only its long vowel is coloured here.
- The edition is the one the owner chose by a photo of its first page: *Tajweed and Tahfeez*, Dar al-Maʻrifa, Damascus. All heavy letters are blue, and the small alef has its own colour. The tests hold that page, letter by letter.
- The source names what it leaves out: heavy letters with tanween, and the rules for stopping at a pause sign inside a verse, stay black although the print colours them.
- Colours are the print's hues, darkened or lightened until they are readable (4.5) on the reader's panel by day and by night.
- Checked against another project, `cpfair/quran-tajweed` (its published results, counted per verse): qalqalah is the same in all 6236 verses, the six-count madd in all but 4, the obligatory madd in all but 12, the permitted madd in all but 8. Where they differ, the source above was kept: it leaves 6:143, 6:144, 10:59 and 27:59 without the six-count madd.
- `cpfair`'s own file must not be used directly: its places belong to an older copy of Tanzil's text, and about a third of them fall on the wrong letter of ours.

## Outlines
Browsers can't colour a mark apart from its letter, and WebKit on Linux puts stacked marks at the wrong height. So each of the 20,810 different words is shaped once by HarfBuzz and drawn as paths.
The tests check that every word of the text has an outline and that no letter is missing from it. 1,487 words spread over the whole text were compared with Chromium's own drawing of the font: none differed by more than 2% of its ink.
The verse is also there as text, for screen readers; if the outlines can't be loaded, that text is shown instead.
