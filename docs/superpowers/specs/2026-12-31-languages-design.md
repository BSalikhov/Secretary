# Languages: short design

**Why.** The owner wants to use the app in the language they think in. Agreed in chat on 31 December 2026.

**What**
- English, Russian and Uzbek. Uzbek uses the new Latin letters of the law signed on 21 October 2026: ö, ğ, ş, ç (in force from 22 April 2027).
- Settings has a Language choice: Same as device, English, Русский, Özbekça. "Same as device" is the default and falls back to English. It is kept on the device, not synced or put in backups, and works without a reload.
- Everything the app says is translated: screens, messages, errors, screen reader labels, the copied summary, `lang` and dates.
- What the owner typed never changes. Records keep keys, so old records and backups need no conversion.

**Not included.** Translating the owner's text, server messages (the app never shows them), the app's name, and backup file names.

**How**
- `src/lib/i18n.ts` holds the choice and `t`, the current dictionary. `src/lib/texts/en.ts` defines the shape; `ru.ts` and `uz.ts` must match it or the build fails. Texts with parts are functions, so each language has its own word order.
- Phrases with a period take the horizon and the period, and each language writes them whole: "Moved to tomorrow", "Перенесено на завтра".
- Plurals use `Intl.PluralRules`. Uzbek has one form after a number.
- Uzbek month and weekday names are in the app, because Chromium has none for Uzbek Latin ("M12 31, Thu").
- Messages already on screen are finished text; saved states such as a sync error are kept as keys, so they follow the language.
- Reem Kufi has no Cyrillic. Russian headings use Commissioner, which is already bundled.

**Approaches considered.** A translation library: more weight for three languages. Swapping words in English sentences: wrong grammar in Russian and Uzbek. A typed dictionary of whole phrases: chosen.

**Checks.** Same texts in every language, plurals, dates, switching without a reload, and every screen at 320px. The owner reads the translations before anything is published.
