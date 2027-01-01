// @vitest-environment happy-dom
import { readFileSync } from 'node:fs'
import { fireEvent, render, waitFor, within } from '@testing-library/vue'
import { beforeEach, expect, test, vi } from 'vitest'
import { isSaved, place, plan, readTo, readUpTo, savePlace, setPlan } from '../src/lib/quran'
import { partRange, VERSES, verseAt } from '../src/lib/quranMap'
import { arabic, shapes, translation } from '../src/lib/quranTexts'
import App from '../src/ui/App.vue'
import { startApp, toast } from '../src/ui/state'
import { click, reset, screen, type } from './ui'

startApp()
const TODAY = '2027-01-14'
const file = (name: string) => readFileSync(`public/quran/${name.includes('.') ? name : `${name}.txt`}`, 'utf8')
let online = true, noShapes = false
vi.stubGlobal('scrollTo', () => {})
// The test browser never scrolls, so words only keep their place, unless a test asks for the outlines.
const unseen = class { observe() {} disconnect() {} }
vi.stubGlobal('IntersectionObserver', unseen)
vi.stubGlobal('fetch', async (url: string) => {
  if (!online) throw new TypeError('offline')
  if (noShapes && url.includes('shapes')) return new Response('', { status: 404 })
  return new Response(file(/quran\/([\w.]+)$/.exec(url)![1]!))
})
beforeEach(() => { online = true; arabic.value = undefined; translation.value = undefined; shapes.value = undefined; localStorage.removeItem('secretary.quran'); reset(new Date(2027, 0, 14, 12)) })
const open = (hash = '#/quran') => { location.hash = hash; dispatchEvent(new Event('hashchange')); return render(App) }
const href = (name: string | RegExp) => screen.getByRole('link', { name }).getAttribute('href')
const verses = () => [...document.querySelectorAll('.verses [data-at]')]
const sheet = () => within(screen.getByRole('dialog'))
/** A verse's text without the number that follows it. */
const signs = (s: string) => s.replace(/[٠-٩]+\s*$/, '').trim()

test('the first visit invites to start, and the list has every surah', async () => {
  open()
  expect(href('Start reading')).toBe('#/quran/surah/1')
  expect(screen.getAllByRole('link', { name: /verses/ })).toHaveLength(114)
  expect(href(/Al-Baqarah.*286 verses/)).toBe('#/quran/surah/2')
})
test('the list switches to the 30 parts', async () => {
  open()
  await click('30 parts', 'tab')
  expect(screen.getAllByRole('link', { name: /^Part \d+/ })).toHaveLength(30)
  expect(href(/^Part 2 From Al-Baqarah, verse 142/)).toBe('#/quran/part/2')
})
test('the search finds a surah, and a verse by its numbers', async () => {
  open()
  await type('Name, number, or 2:255', 'yasin')
  expect(screen.getAllByRole('link', { name: /verses/ })).toHaveLength(1)
  expect(href(/Yā-Sīn/)).toBe('#/quran/surah/36')
  await type('Name, number, or 2:255', '2:255')
  expect(href('Go to Al-Baqarah, verse 255')).toBe('#/quran/surah/2/255')
  await type('Name, number, or 2:255', 'zzz')
  screen.getByText(/^Nothing found/)
})
test('a surah opens in Arabic, every verse exactly as in the source', async () => {
  open('#/quran/surah/2')
  await waitFor(() => expect(verses()).toHaveLength(286))
  const source = file('arabic').split('\n').filter(l => /^2\|/.test(l)).map(l => l.split('|')[2]!)
  const opening = document.querySelector('.opening')!.textContent!.trim()
  expect(verses().map((v, i) => (i ? '' : `${opening} `) + signs(v.textContent!))).toEqual(source)
  expect(verses()[254]!.textContent).toContain('٢٥٥')
})
test('the first surah has no separate basmala, and the ninth has none at all', async () => {
  const { unmount } = open('#/quran/surah/1')
  await waitFor(() => expect(verses()).toHaveLength(7))
  expect(document.querySelector('.opening')).toBeNull()
  unmount()
  open('#/quran/surah/9')
  await waitFor(() => expect(verses()).toHaveLength(129))
  expect(document.querySelector('.opening')).toBeNull()
})
test('the tabs switch to the translation, exactly as published, and the choice is kept', async () => {
  const { unmount } = open('#/quran/surah/112')
  await click('Translation', 'tab')
  await waitFor(() => expect(verses()).toHaveLength(4))
  expect(screen.getByRole('tab', { name: 'Translation' }).getAttribute('aria-selected')).toBe('true')
  const rows = [...file('uzbek').matchAll(/^\d+,112,\d+,"(.*?)","/gm)].map(m => m[1])
  expect(verses().map(v => v.querySelector('.meaning')!.textContent)).toEqual(rows)
  unmount()
  open('#/quran/surah/113')
  await waitFor(() => expect(verses()).toHaveLength(5))
  expect(document.querySelector('.meaning')).not.toBeNull()
})
test('a note opens by its mark', async () => {
  localStorage.setItem('secretary.quran', JSON.stringify({ tab: 'translation' }))
  open('#/quran/surah/1')
  const mark = (await screen.findAllByRole('button', { name: 'Note' }))[0]!
  expect(screen.queryByText(/Мақтов-олқишга/)).toBeNull()
  await fireEvent.click(mark)
  screen.getByText(/^\[1\]Мақтов-олқишга/)
  expect(screen.queryByRole('dialog')).toBeNull()
})
test('a part spans surahs, and each new one has its name and basmala', async () => {
  open('#/quran/part/30')
  await waitFor(() => expect(verses()).toHaveLength(564))
  expect(document.querySelectorAll('.opening')).toHaveLength(37)
  screen.getByRole('heading', { name: /An-Naba/ })
})
test('tapping a verse marks how far is read, with undo', async () => {
  open('#/quran/surah/112')
  await screen.findByRole('button', { name: 'Verse 3' })
  screen.getByText(/^Tap a verse/)
  await click('Verse 3')
  sheet().getByRole('heading', { name: 'Al-Ikhlās, verse 3' })
  await fireEvent.click(sheet().getByRole('button', { name: 'I read up to here' }))
  expect(readUpTo()).toBe(verseAt(112, 3))
  expect(toast.value!.text).toBe('Marked as read up to Al-Ikhlās, verse 3')
  toast.value!.undo!()
  expect(readUpTo()).toBe(0)
})
test('a verse is saved, listed and removed', async () => {
  const { unmount } = open('#/quran/surah/112')
  await screen.findByRole('button', { name: 'Verse 2' })
  await click('Verse 2'); await click('Save this verse')
  expect(isSaved(verseAt(112, 2))).toBe(true)
  unmount()
  open('#/quran/saved')
  expect(href(/^Al-Ikhlās, verse 2/)).toBe('#/quran/surah/112/2')
  await click('Remove from saved')
  await screen.findByText(/^Nothing is saved yet/)
})
test('the end of a surah marks it as read and leads on', async () => {
  open('#/quran/surah/1')
  await click('I read up to here')
  expect(readUpTo()).toBe(7)
  expect(href('Next: Al-Baqarah')).toBe('#/quran/surah/2')
})
test('Continue returns to the verse, the same way it was opened', async () => {
  savePlace(verseAt(114, 2), 'surah')
  const { unmount } = open()
  screen.getByText('An-Nās, verse 2')
  expect(href('Continue')).toBe('#/quran/surah/114/2')
  unmount()
  // Someone who reads by parts goes on by parts.
  savePlace(verseAt(2, 200), 'part')
  const again = open()
  expect(href('Continue')).toBe('#/quran/part/2/2:200')
  again.unmount()
  savePlace(verseAt(114, 2), 'surah')
  open('')
  await click('Continue')
  expect(location.hash).toBe('#/quran/surah/114/2')
})
test('a page that was left before its text arrived does not become the place', async () => {
  savePlace(verseAt(2, 200), 'surah')
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  try {
    const { unmount } = open('#/quran/surah/112')
    unmount()
    await vi.waitFor(() => expect(arabic.value && shapes.value).toBeTruthy())
    await vi.advanceTimersByTimeAsync(10_000)
  } finally { vi.useRealTimers() }
  expect(place()!.at).toBe(verseAt(2, 200))
})
test('the page asks whether what lies before the place is read, but not after a visit elsewhere', async () => {
  readTo(verseAt(2, 100), TODAY)
  savePlace(verseAt(36, 5), 'surah')
  const { unmount } = open()
  expect(screen.queryByText(/Have you read everything/)).toBeNull()
  expect(href('Read up to: Al-Baqarah, verse 100')).toBe('#/quran/surah/2/101')
  unmount()
  savePlace(verseAt(2, 200), 'surah')
  open()
  await click('Yes, mark it as read')
  expect(readUpTo()).toBe(verseAt(2, 199))
})
test('a plan for Ramadan is made in two taps and shown on its first day', async () => {
  const { unmount } = open('#/quran/plan')
  await click(/^In Ramadan/)
  expect(plan()).toMatchObject({ start: '2027-02-08', finish: '2027-03-08' })
  await screen.findByText('The plan starts on 8 February')
  unmount()
  reset(new Date(2027, 1, 9, 12))
  setPlan('2027-02-08', '2027-03-09', TODAY)
  readTo(partRange(1)[1], '2027-02-08')
  open()
  screen.getByText('Today: part 2'); screen.getByText('Up to Al-Baqarah, verse 252')
})
test('days that make no sense are refused', async () => {
  open('#/quran/plan')
  await click('Choose the days yourself')
  await fireEvent.update(screen.getByLabelText('First day'), '2027-02-10')
  await fireEvent.update(screen.getByLabelText('Last day'), '2027-02-01')
  screen.getByRole('alert')
  expect((screen.getByRole('button', { name: 'Make the plan' }) as HTMLButtonElement).disabled).toBe(true)
})
test('the whole Quran is read', async () => {
  readTo(VERSES, TODAY)
  open()
  screen.getByText('You have read the whole Quran')
  await click('Start again from the beginning')
  expect(readUpTo()).toBe(0)
})
test('without internet it says what to do, and tries again', async () => {
  online = false
  open('#/quran/surah/1')
  await screen.findByText(/^The text did not open/)
  online = true
  await click('Try again')
  await waitFor(() => expect(verses()).toHaveLength(7))
})
test('the sources are named, with links to them', async () => {
  open()
  expect(href('Tanzil Project, tanzil.net')).toBe('https://tanzil.net')
  expect(href('QuranEnc.com')).toMatch(/^https:\/\/quranenc\.com/)
})
test('a wrong address leads to the list', () => {
  for (const bad of ['surah/0', 'surah/115', 'part/31', 'surah/x']) { const { unmount } = open(`#/quran/${bad}`); screen.getByRole('tab', { name: 'Surahs' }); unmount() }
})
test('the recitation rules are in colour, with a key, and can be turned off', async () => {
  vi.stubGlobal('IntersectionObserver', undefined)
  open('#/quran/surah/1')
  await waitFor(() => expect(verses()).toHaveLength(7))
  expect(new Set([...document.querySelectorAll('.flow path.on')].map(p => p.classList[1]))).toEqual(new Set(['silent', 'heavy', 'madd2', 'madd246', 'madd6']))
  expect(document.querySelector('.key-at-end')!.textContent).toContain('Echoing sound (qalqalah)')
  await click('What the colours mean')
  sheet().getByText('Heavy letter (tafkhim)')
  await fireEvent.click(sheet().getByRole('button', { name: 'Close' }))
  await click('How the text looks')
  await fireEvent.click(screen.getByLabelText('Colour the recitation rules (tajweed)'))
  await waitFor(() => expect(document.querySelectorAll('.flow path.on')).toHaveLength(0))
  expect(document.querySelectorAll('.flow path').length).toBeGreaterThan(20)
  vi.stubGlobal('IntersectionObserver', unseen)
})
test('without the outlines the same text is shown as letters', async () => {
  noShapes = true
  open('#/quran/surah/1')
  await waitFor(() => expect(verses()).toHaveLength(7))
  expect(document.querySelector('.flow svg.word')).toBeNull()
  expect(verses().map(v => signs(v.textContent!))).toEqual(arabic.value!.verses.slice(0, 7))
  noShapes = false
})
