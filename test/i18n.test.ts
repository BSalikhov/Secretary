import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { label, relative, spanOf, type Horizon } from '../src/lib/dates'
import { AppError, choice, language, LANGUAGES, matchLanguage, readChoice, setLanguage, t, texts, type Language } from '../src/lib/i18n'
import { asText, saveReview, summarise } from '../src/lib/review'
import { addItem, items } from '../src/lib/items'
import { exportBackup, getState, restore } from '../src/lib/store'

const nye = new Date(2026, 11, 31, 12)
beforeEach(() => { restore([]); localStorage.clear(); setLanguage('en') })
afterEach(() => vi.restoreAllMocks())
const codes = Object.keys(LANGUAGES) as Language[]

const SPANS: [Horizon, string][] = [
  ['day', '2026-12-30'], ['day', '2026-12-31'], ['day', '2027-01-01'], ['day', '2027-01-15'],
  ['week', '2026-W52'], ['week', '2026-W53'], ['week', '2027-W01'], ['week', '2027-W05'],
  ['month', '2026-11'], ['month', '2026-12'], ['month', '2027-01'], ['month', '2027-05'],
  ['year', '2025'], ['year', '2026'], ['year', '2027'], ['year', '2030'], ['later', 'later'],
]
const spans = SPANS.map(([h, k]) => spanOf(h, k, nye))
/** Every text of a language by its path. Functions are called with sample values. */
function flat(x: unknown, path = ''): [string, string][] {
  if (typeof x === 'string') return [[path, x]]
  if (typeof x === 'function') {
    if (/^\.(name|label|moved|move|addedTo|from|within)$/.test(path)) return spans.map((s, i) => [`${path}(${i})`, x(s)])
    if (path === '.addFor') return spans.flatMap((s, i) => [true, false].map(g => [`${path}(${i},${g})`, x(s, g)] as [string, string]))
    if (path === '.lowScores' || path === '.list') return [[path, x(['1', '2', '3'])]]
    if (path === '.stamp' || path === '.monthShort' || path === '.dayMonth' || path === '.range') return [[path, x(nye, nye)]]
    return [1, 2, 5, 21].flatMap(n => flat(x(n, n, n), `${path}(${n})`))
  }
  return Object.entries(x as object).flatMap(([k, v]) => flat(v, `${path}.${k}`))
}

test.each(codes)('%s has every text, and none is empty', (code) => {
  const mine = flat(texts[code])
  expect(mine.map(([p]) => p)).toEqual(flat(texts.en).map(([p]) => p))
  expect(mine.filter(([, s]) => !s.trim() || /undefined|NaN|\[object|M\d\d/.test(s))).toEqual([])
})
test('Russian is in Cyrillic, and Uzbek uses the new letters', () => {
  const name = /secretary|SYNC_KEY|json|FPL|fantasy\.premierleague\.com|Points|entry|Wildcard|Free Hit|Bench Boost|Triple Captain/gi
  expect(flat(texts.ru).filter(([, s]) => /[a-z]/i.test(s.replace(name, '')))).toEqual([])
  expect(flat(texts.uz).filter(([, s]) => /sh|ch|[og][‘’ʻʼ'`]|w|[а-я]/i.test(s.replace(name, '')))).toEqual([])
})

test('dates are written the way each language writes them', () => {
  const all = (l: Language) => {
    setLanguage(l)
    return [label('day', '2026-12-31'), label('week', '2026-W53'), label('month', '2026-12'), relative('week', '2027-W01', nye)]
  }
  expect(all('en')).toEqual(['Thursday 31 December', '28 Dec to 3 Jan', 'December 2026', 'Next week'])
  expect(all('ru')).toEqual(['Четверг, 31 декабря', '28 декабря – 3 января', 'Декабрь 2026', 'Следующая неделя'])
  expect(all('uz')).toEqual(['31-dekabr, payşanba', '28-dekabr – 3-yanvar', '2026-yil dekabr', 'Keyingi hafta'])
})
test('phrases about a period use the right cases', () => {
  const say = (l: Language, f: 'moved' | 'from', h: Horizon, k: string) => texts[l][f](spanOf(h, k, nye))
  expect(say('en', 'moved', 'day', '2027-01-01')).toBe('Moved to tomorrow')
  expect(say('en', 'moved', 'month', '2027-02')).toBe('Moved to February 2027')
  expect(say('ru', 'moved', 'day', '2027-01-01')).toBe('Перенесено на завтра')
  expect(say('ru', 'moved', 'day', '2027-01-15')).toBe('Перенесено на пятницу, 15 января')
  expect(say('ru', 'moved', 'week', '2027-W01')).toBe('Перенесено на следующую неделю')
  expect(say('ru', 'moved', 'month', '2027-02')).toBe('Перенесено на февраль 2027')
  expect(say('ru', 'from', 'day', '2026-12-30')).toBe('Со вчерашнего дня')
  expect(say('ru', 'from', 'day', '2026-12-22')).toBe('Со вторника, 22 декабря')
  expect(say('ru', 'from', 'month', '2026-09')).toBe('С сентября 2026')
  expect(say('uz', 'moved', 'day', '2027-01-01')).toBe('Ertangi kunga köçirildi')
  expect(say('uz', 'moved', 'day', '2027-01-15')).toBe('15-yanvar, jumaga köçirildi')
  expect(say('uz', 'from', 'week', '2026-W52')).toBe('Ötgan haftadan qolgan')
})
test('two days are written with their years', () => {
  const say = (l: Language, to: Date) => texts[l].range(new Date(2026, 1, 18), to)
  expect(say('en', new Date(2026, 2, 19))).toBe('18 Feb to 19 Mar 2026')
  expect(say('en', new Date(2027, 2, 19))).toBe('18 Feb 2026 to 19 Mar 2027')
  expect(say('ru', new Date(2027, 2, 19))).toBe('18 февраля 2026 – 19 марта 2027')
  expect(say('uz', new Date(2026, 2, 19))).toBe('2026-yil 18-fevral – 19-mart')
})
test('plurals', () => {
  const say = (l: Language) => [1, 2, 5, 11, 21].map(n => texts[l].records(n))
  expect(say('en')).toEqual(['1 record', '2 records', '5 records', '11 records', '21 records'])
  expect(say('ru')).toEqual(['1 запись', '2 записи', '5 записей', '11 записей', '21 запись'])
  expect(say('uz')).toEqual(['1 ta yozuv', '2 ta yozuv', '5 ta yozuv', '11 ta yozuv', '21 ta yozuv'])
  expect(texts.en.size(1)).toBe('1 plan or goal')
})

test('the device\'s first supported language is used, otherwise English', () => {
  expect(matchLanguage(['kk-KZ', 'ru-RU', 'en-US'])).toBe('ru')
  expect(matchLanguage(['uz-Cyrl-UZ'])).toBe('uz')
  expect(matchLanguage(['fr', 'toString'])).toBe('en')
  expect(matchLanguage([])).toBe('en')
})
test('the choice is remembered on the device, and not in backups', () => {
  setLanguage('uz')
  expect([language.value, readChoice()]).toEqual(['uz', 'uz'])
  expect(exportBackup()).not.toContain('uz')
  setLanguage('')
  expect([choice.value, readChoice()]).toEqual(['', ''])
})
test('an unknown stored choice counts as none', () => {
  for (const bad of ['xx', 'constructor', '{']) {
    localStorage.setItem('secretary.language', bad)
    expect(readChoice()).toBe('')
  }
})
test('the language changes even when it can\'t be saved', () => {
  vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new Error('full') })
  setLanguage('ru')
  expect(language.value).toBe('ru')
})
test('an error follows the language', () => {
  const e = new AppError('server', 500)
  expect(e.message).toBe('The server did not answer properly (500). Changes are saved here.')
  setLanguage('ru')
  expect(e.message).toBe(t.value.errors.server(500))
  expect(e.message).toContain('Сервер')
})
test('the summary is translated around the owner\'s own words, and records stay the same', () => {
  addItem({ title: 'Learn قرآن и ўзбекча', horizon: 'year', period: '2026', state: 'done', area: 'faith' })
  saveReview(2026, { ratings: { faith: 5 }, answers: { proud: 'My family' } })
  const before = JSON.stringify(getState().records)
  const text = (l: Language) => { setLanguage(l); return asText(2026, summarise(2026, items(getState().records), nye)) }
  expect(text('en')).toContain('2026 in review\n\nDone in 2026\n- Learn قرآن и ўзбекча\n\nAreas of life\n- Faith: Strong')
  expect(text('ru')).toContain('Итоги 2026 года\n\nСделано в 2026 году\n- Learn قرآن и ўзбекча\n\nСферы жизни\n- Вера: Отлично')
  expect(text('uz')).toContain('- Learn قرآن и ўзбекча')
  expect(text('uz')).toContain('- My family')
  expect(JSON.stringify(getState().records)).toBe(before)
})
