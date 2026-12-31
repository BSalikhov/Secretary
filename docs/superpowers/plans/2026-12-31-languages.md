# Languages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** English, Russian and Uzbek (new Latin letters) across the app, chosen in Settings.

**Architecture:** `src/lib/i18n.ts` holds the choice and `t`, a computed dictionary. `src/lib/texts/{en,ru,uz}.ts` hold whole phrases; those about a period take a `Span`. `dates.ts` keeps the calendar arithmetic and asks `t` for names.

**Tech Stack:** Vue 3, TypeScript 6, Vitest; no new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-31-languages-design.md`

## Global Constraints

- English text stays exactly as it is; existing tests run in English.
- Uzbek uses ö, ğ, ş, ç; never oʻ, gʻ, sh, ch. The apostrophe is ’.
- Records keep keys. The language is kept in `secretary.language`, on the device only.
- Nothing scrolls sideways at 320px. Nothing is pushed to `main` until the owner agrees.

## Review Focus

- A damaged or unknown stored choice: falls back to the device's language (Task 1).
- Full storage: the language still switches for this visit (Task 1).
- An error on screen when the language changes: it is translated too (Task 1).
- Titles typed in another language or script: shown and copied unchanged (Task 2).
- Long Russian and Uzbek words at 320px on every screen (Task 3).

### Task 1: Dictionary, choice, dates and errors

**Files:** create `src/lib/i18n.ts`, `src/lib/texts/{en,ru,uz}.ts`, `test/i18n.test.ts`; modify `src/lib/{dates,items,review,store,sync}.ts`.

**Produces:** `t`, `language`, `choice`, `setLanguage(c: Language | '')`, `matchLanguage(codes)`, `LANGUAGES`, `AppError(key, detail?)`; `Span { h, key, near?, start, last }`, `spanOf(h, key, now)`; `AREAS`, `QUESTIONS` as key lists.

- [ ] Tests: same shape in all languages, no old Uzbek letters, plurals, dates, choice, errors. See them fail.
- [ ] Implement; `npm test` passes. Commit.

### Task 2: Screens and the Language setting

**Files:** modify every component in `src/ui` with text, `state.ts`, `styles.css`; create `test/language.test.ts`.

- [ ] Tests: switching in Settings changes the screen, `lang` and dates without a reload; typed text and records don't change; no English left on any screen. See them fail.
- [ ] Implement; `npm test` and `vue-tsc` pass. Commit.

### Task 3: Real browser, layout, documents

**Files:** modify `e2e/run.mjs`, `src/styles.css`, `CLAUDE.md`, `docs/ROADMAP.md`.

- [ ] Every screen in Russian and Uzbek at 320px, with screenshots; look at them and fix what doesn't fit.
- [ ] All three checks pass. Commit, show the owner, and wait before publishing.
