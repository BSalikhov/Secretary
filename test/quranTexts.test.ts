// The text of the Quran. A failure here means the app could show a wrong verse: never change a number below to make it pass.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { COUNTS, NAMES, numberOf, PAGES, pageOf, pageRange, PARTS, partOf, partRange, surahOf, surahRange, SURAHS, UZ_CYRILLIC, VERSES, verseAt } from '../src/lib/quranMap'
import { coloursOf, drawWord, lineUp, parseArabic, parseColours, parseShapes, parseTranslation, RULES, rulesAt } from '../src/lib/quranTexts'

const file = (name: string) => readFileSync(new URL(name, import.meta.url))
const arabicFile = file('../public/quran/arabic.txt'), uzbekFile = file('../public/quran/uzbek.txt')
const arabic = parseArabic(arabicFile.toString('utf8')), uzbek = parseTranslation(uzbekFile.toString('utf8'))
const coloursFile = file('../public/quran/tajweed.txt'), colours = parseColours(coloursFile.toString('utf8'))
const shapesFile = file('../public/quran/shapes.json'), shapes = parseShapes(shapesFile.toString('utf8'))
const meta = file('quran-data.xml').toString('utf8')
const starts = (tag: string) => [...meta.matchAll(new RegExp(`<${tag} index="\\d+" sura="(\\d+)" aya="(\\d+)"`, 'g'))].map(m => [Number(m[1]), Number(m[2])])
const where = (at: number) => [surahOf(at), numberOf(at)]
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex')

test('both files are exactly the ones that were checked', () => {
  expect(sha(arabicFile)).toBe('f304ac6ffd3725b5b5d3f4a60e5b4746bafbd2cdc704381b93098c3fead894bf')
  expect(sha(uzbekFile)).toBe('f1dde4af517f55a00471195b0b3f391f35651790553eeb9d7346fd0881335e12')
})
test('the colours are exactly the ones that were checked, and say where they are from', () => {
  expect(sha(coloursFile)).toBe('ba260fbb4ec6b6c6c166912764152f63873d53e0ad79b8a0b8f20752bbc1223f')
  expect(coloursFile.toString()).toContain('(c) 2026 Quranpedia, CC BY 4.0')
})
test('each colour stands on letters and marks of a verse, never on a space or a pause sign, and never twice', () => {
  expect(colours).toHaveLength(VERSES)
  const wrong: unknown[] = []
  arabic.verses.forEach((verse, i) => {
    let end = 0
    for (const { rule, from, to } of coloursOf(colours[i]!)) {
      const piece = verse.slice(from, to)
      if (!RULES.includes(rule) || from < end || to > verse.length || !piece || /[ \u06d6-\u06dc\u06de\u06e9]/.test(piece)) wrong.push([i + 1, rule, piece])
      end = to
    }
  })
  expect(wrong).toEqual([])
})
test('the colours follow what the rules are about', () => {
  const on = (rule: string) => [...new Set(arabic.verses.flatMap((v, i) => coloursOf(colours[i]!).filter(c => c.rule === rule).map(c => v[c.from]!)))].filter(c => c >= 'ء' && c <= 'ي' && c < '\u064b' || c > '\u066f').sort().join('')
  const letters = (s: string) => [...s].sort().join('')
  expect(on('qalqalah')).toBe(letters('قطبجد'))
  // The seven heavy letters, ra, and the lam of the name Allah.
  expect(on('heavy')).toBe(letters('خصضغطقظرل'))
  // The small alef, waw and ya.
  expect(on('madd2')).toBe(letters('\u0670\u06e5\u06e6'))
})
test('the first surah is coloured as on its printed page', () => {
  const seen = (v: number) => coloursOf(colours[v - 1]!).map(c => `${c.rule} ${arabic.verses[v - 1]!.slice(c.from, c.to).replace(/[\u064b-\u0652]/g, '')}`)
  expect(seen(1)).toEqual(['silent ل', 'heavy ر', 'madd2 \u0670', 'silent ل', 'heavy ر', 'madd246 ي'])
  expect(seen(6)).toEqual(['silent ل', 'heavy صر', 'madd2 \u0670', 'heavy ط', 'heavy ق', 'madd246 ي'])
  expect(seen(7)).toEqual(['heavy صر', 'madd2 \u0670', 'heavy ط', 'heavy غ', 'heavy غض', 'silent ل', 'heavy ض', 'madd6 ا\u0653', 'madd246 ي'])
})
test('every word has its outline, which draws every letter and mark', () => {
  expect(sha(shapesFile)).toBe('ba3bd26b903f1f051c8eb76a31cd75a230d4f27cc9b86ee232a6b5769a3f348e')
  const missing: string[] = []
  for (const verse of [...arabic.verses, ...arabic.openings.filter(Boolean)]) for (const { text, whole } of lineUp(verse)) for (const w of whole ? [text] : text.split(' ')) {
    if (!w) continue
    const s = shapes.words[w], drawn = new Set(s?.filter((_, i) => i && i % 4 === 0))
    // Letters are checked one by one. A mark may be drawn together with its neighbour.
    if (!s || [...w].some((c, i) => /[\u0621-\u064a\u0671\u06e5\u06e6]/.test(c) && c !== 'ـ' && !drawn.has(i)) || s.some((g, i) => i % 4 === 1 && !shapes.glyphs[g])) missing.push(w)
  }
  expect(missing).toEqual([])
})
test('a word is drawn in one path for each colour, and nothing is lost by colouring', () => {
  const [word] = arabic.verses[0]!.split(' ').slice(2), start = arabic.verses[0]!.indexOf(word!)
  const plain = drawWord(shapes, word!, [], 0)!, inColour = drawWord(shapes, word!, rulesAt(colours[0]), start)!
  expect(plain.paths.map(p => p.rule)).toEqual([''])
  expect(new Set(inColour.paths.map(p => p.rule))).toEqual(new Set(['', 'silent', 'heavy', 'madd2']))
  const steps = (w: typeof plain) => w.paths.flatMap(p => p.d.split('M')).filter(Boolean).sort()
  expect(steps(inColour)).toEqual(steps(plain))
  expect(inColour.width).toBe(plain.width)
})
test('the files keep the notices their licences ask for', () => {
  expect(arabicFile.toString()).toContain('Tanzil Quran Text (Uthmani, Version 1.1)')
  expect(arabicFile.toString()).toContain('CHANGING IT IS NOT ALLOWED')
  expect(uzbekFile.toString()).toContain('uzbek_mansour/v1.0.1-csv.1')
})
test('114 surahs and 6236 verses, the same in both texts, and none is empty', () => {
  expect([COUNTS.length, COUNTS.reduce((a, b) => a + b), arabic.verses.length, uzbek.length]).toEqual([114, VERSES, VERSES, VERSES])
  expect(arabic.verses.filter(v => !v.trim())).toEqual([])
  expect(uzbek.filter(v => !v.text.trim())).toEqual([])
})
test('every surah has the right number of verses, numbered in order, in both files', () => {
  const places = (rows: RegExpStringIterator<RegExpExecArray>) => [...rows].map(m => `${Number(m[1])}:${Number(m[2])}`)
  const expected = COUNTS.flatMap((n, s) => Array.from({ length: n }, (_, v) => `${s + 1}:${v + 1}`))
  expect(places(arabicFile.toString().matchAll(/^(\d+)\|(\d+)\|/gm))).toEqual(expected)
  expect(places(uzbekFile.toString().matchAll(/^\d+,(\d+),(\d+),"/gm))).toEqual(expected)
  expect([...meta.matchAll(/<sura index="\d+" ayas="(\d+)"/g)].map(m => Number(m[1]))).toEqual(COUNTS)
})
test('nothing is lost or changed between the file and the screen', () => {
  const lines = arabicFile.toString().split('\n').filter(l => /^\d+\|/.test(l)).map(l => l.split('|')[2]!)
  lines.forEach((line, i) => {
    const s = surahOf(i + 1), first = numberOf(i + 1) === 1
    expect(first && arabic.openings[s - 1] ? `${arabic.openings[s - 1]} ${arabic.verses[i]}` : arabic.verses[i]).toBe(line)
  })
  const rows = [...uzbekFile.toString().matchAll(/^\d+,\d+,\d+,"((?:[^"]|"")*)","((?:[^"]|"")*)"\r?$/gm)]
  expect(rows.map(m => m[1]!.replaceAll('""', '"'))).toEqual(uzbek.map(v => v.text))
  expect(rows.map(m => m[2]!.replaceAll('""', '"'))).toEqual(uzbek.map(v => v.note))
})
test('the basmala is a verse in the first surah, absent in the ninth, and stands before all others', () => {
  const letters = (s: string) => s.replace(/[^\u0621-\u064a\u0671]/g, '')
  const basmala = letters(arabic.verses[0]!)
  expect(basmala).toBe(letters('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'))
  expect(arabic.openings.map((o, i) => o ? 0 : i + 1).filter(Boolean)).toEqual([1, 9])
  expect(arabic.openings.filter(Boolean).every(o => letters(o) === basmala)).toBe(true)
  expect(arabic.verses.filter((v, i) => i && letters(v).startsWith(basmala))).toEqual([])
})
test('a pause sign never leaves its word, and nothing changes by that', () => {
  const alone = /(^| )[^\u0621-\u064a\u0671 ]+(?= |$)/
  for (const verse of arabic.verses) {
    const pieces = lineUp(verse)
    expect(pieces.map(p => p.text).join('')).toBe(verse)
    // Only pieces that hold together may have a sign that stands alone, and never without a word.
    expect(pieces.filter(p => p.whole ? !/[\u0621-\u064a]/.test(p.text) : alone.test(p.text.trimEnd()))).toEqual([])
  }
const words = arabic.verses[8]!.split(' ')
  expect(lineUp(arabic.verses[8]!).filter(p => p.whole).map(p => p.text)).toEqual([words.slice(3, 5).join(' '), words.slice(5, 7).join(' '), words.at(-1)])
})
test('each mark [1] in the translation has its note', () => {
  const marked = uzbek.filter(v => /\[\d+\]/.test(v.text))
  expect(marked).toHaveLength(527)
  expect(uzbek.filter(v => v.note)).toEqual(marked)
  expect(marked.every(v => v.note.startsWith(v.text.match(/\[\d+\]/)![0]))).toBe(true)
})
test('the 30 parts start exactly where they should', () => {
  // The same in Tanzil's metadata and in the King Fahd Complex's own edition.
  const known = [[1, 1], [2, 142], [2, 253], [3, 93], [4, 24], [4, 148], [5, 82], [6, 111], [7, 88], [8, 41], [9, 93], [11, 6], [12, 53], [15, 1], [17, 1],
    [18, 75], [21, 1], [23, 1], [25, 21], [27, 56], [29, 46], [33, 31], [36, 28], [39, 32], [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1]]
  expect(PARTS.map(where)).toEqual(known)
  expect(starts('juz')).toEqual(known)
})
test('pages are those of the metadata', () => {
  expect(PAGES).toHaveLength(604)
  expect(PAGES.map(where)).toEqual(starts('page'))
})
test('a verse is found by its surah, part and page, and ranges leave no gap', () => {
  expect([verseAt(1, 1), verseAt(2, 1), verseAt(114, 6)]).toEqual([1, 8, VERSES])
  expect([where(262), partOf(148), partOf(149), pageOf(VERSES)]).toEqual([[2, 255], 1, 2, 604])
  for (const [list, range] of [[SURAHS, surahRange], [PARTS, partRange], [PAGES, pageRange]] as const) {
    const ranges = list.map((_, i) => range(i + 1))
    expect([ranges[0]![0], ranges.at(-1)![1]]).toEqual([1, VERSES])
    ranges.slice(1).forEach((r, i) => expect(r[0]).toBe(ranges[i]![1] + 1))
  }
})
test('every surah has a name in each language', () => {
  for (const names of [...Object.values(NAMES), UZ_CYRILLIC]) expect(names.filter(Boolean)).toHaveLength(114)
  expect(NAMES.ar).toEqual([...meta.matchAll(/<sura .*? name="(.*?)"/g)].map(m => m[1]))
  expect([NAMES.uz[1], NAMES.uz[35], NAMES.uz[25], NAMES.en[1]]).toEqual(['Baqara', 'Yosin', 'Şuʼaro', 'Al-Baqarah'])
  expect(NAMES.uz.join()).not.toMatch(/sh|ch|[а-яқғҳў]/i)
  expect(NAMES.ru.join()).not.toMatch(/[a-z]/i)
})
test('a damaged or cut file is refused instead of shown', () => {
  expect(() => parseArabic('<!doctype html>')).toThrow()
  expect(() => parseArabic(arabicFile.toString().slice(0, 500_000))).toThrow()
  expect(() => parseTranslation(uzbekFile.toString().slice(0, 500_000))).toThrow()
})
