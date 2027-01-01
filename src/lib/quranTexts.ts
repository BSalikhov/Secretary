// Reads the two published texts. They lie in `public/quran` exactly as their sources gave them, and are never changed.
import { shallowRef, type ShallowRef } from 'vue'
import { COUNTS, VERSES } from './quranMap'

export interface Arabic {
  verses: string[]
  /** What stands before the first verse of each surah without being counted: the basmala, or nothing. */
  openings: string[]
}
export interface Translated { text: string; /** The translator's note, marked [1] in the text. */ note: string }

const check = (ok: boolean) => { if (!ok) throw new Error('The text is incomplete') }

/** Tanzil's file: one verse a line, as `surah|verse|text`. It writes the basmala at the start of the first verse. */
export function parseArabic(file: string): Arabic {
  const verses = [...file.matchAll(/^\d+\|\d+\|(.*)$/gm)].map(m => m[1]!)
  check(verses.length === VERSES)
  let at = 0
  const openings = COUNTS.map((count, i) => {
    const first = at
    at += count
    // It is a verse of its own in the first surah, and the ninth has none.
    if (i === 0 || i === 8) return ''
    const cut = /^(?:\S+ ){4}/.exec(verses[first]!)
    check(!!cut)
    verses[first] = verses[first]!.slice(cut![0].length)
    return cut![0].trimEnd()
  })
  return { verses, openings }
}

export interface Piece { text: string; whole: boolean; last?: boolean }
/**
 * A verse in pieces for the screen. Those that are `whole` stay on one line: a word with its pause sign, which the text writes
 * after a space, and the last word, which the sign of the verse follows. Together the pieces are the verse, unchanged.
 */
export function lineUp(verse: string): Piece[] {
  const words: string[] = [], isWord = (s: string) => /[\u0621-\u064a]/.test(s)
  // ۞ stands before its word, all other signs after it.
  for (const w of verse.split(' ')) if (words.length && (!isWord(w) && w !== '۞' || words.at(-1) === '۞')) words.push(`${words.pop()} ${w}`); else words.push(w)
  const out: Piece[] = []
  words.forEach((w, i) => {
    const last = i === words.length - 1, whole = last || w.includes(' '), space = last ? '' : ' '
    if (whole) out.push({ text: w, whole, last }, ...space ? [{ text: space, whole: false }] : [])
    else if (out.length && !out.at(-1)!.whole) out.at(-1)!.text += w + space
    else out.push({ text: w + space, whole })
  })
  return out
}

/** QuranEnc's file: a table with the columns id, sura, aya, translation, footnotes. */
export function parseTranslation(file: string): Translated[] {
  const plain = (s: string) => s.replaceAll('""', '"')
  const rows = [...file.matchAll(/^\d+,\d+,\d+,"([^"]*(?:""[^"]*)*)","([^"]*(?:""[^"]*)*)"\r?$/gm)].map(m => ({ text: plain(m[1]!), note: plain(m[2]!) }))
  check(rows.length === VERSES)
  return rows
}

/** The entries of the printed legend, in the order of their letters in the file: a to h. */
export const RULES = ['madd6', 'madd5', 'madd246', 'madd2', 'ghunnah', 'silent', 'heavy', 'qalqalah'] as const
export interface Coloured { rule: typeof RULES[number]; from: number; to: number }
/** The colours of the recitation rules: a line for each verse, as `surah|verse|places`. */
export function parseColours(file: string): string[] {
  const lines = [...file.matchAll(/^\d+\|\d+\|(.*)$/gm)].map(m => m[1]!)
  check(lines.length === VERSES)
  return lines
}
export const coloursOf = (line: string): Coloured[] => [...line.matchAll(/([a-h])(\d+)(?:\+(\d+))?/g)]
  .map(m => ({ rule: RULES[m[1]!.charCodeAt(0) - 97]!, from: Number(m[2]), to: Number(m[2]) + Number(m[3] ?? 1) }))

/** Each word of the Arabic as outlines, because browsers can't colour a mark apart from its letter and some place marks wrongly. */
export interface Shapes { glyphs: string[]; /** Width, then for each glyph: its number, x, y and the character it draws. */ words: Record<string, number[]> }
export function parseShapes(file: string): Shapes {
  const s = JSON.parse(file) as Shapes
  check(s.glyphs?.length > 0 && Object.keys(s.words ?? {}).length > 20_000)
  return s
}
/** Which rule each character of a verse follows. */
export function rulesAt(line = ''): (Coloured['rule'] | undefined)[] {
  const out: (Coloured['rule'] | undefined)[] = []
  for (const { rule, from, to } of coloursOf(line)) for (let i = from; i < to; i++) out[i] = rule
  return out
}
/** A word in thousandths of the text size, with one path for each colour. `start` is where the word stands in its verse. */
export function drawWord(shapes: Shapes, word: string, rules: (Coloured['rule'] | undefined)[], start: number): { width: number; paths: { rule: string; d: string }[] } | undefined {
  const s = shapes.words[word]
  if (!s) return undefined
  const paths = new Map<string, string>()
  for (let i = 1; i < s.length; i += 4) {
    const rule = rules[start + s[i + 3]!] ?? ''
    paths.set(rule, `${paths.get(rule) ?? ''}M${s[i + 1]} ${s[i + 2]}${shapes.glyphs[s[i]!]}`)
  }
  return { width: s[0]!, paths: [...paths].map(([rule, d]) => ({ rule, d })) }
}

export const arabic = shallowRef<Arabic>()
export const translation = shallowRef<Translated[]>()
export const colours = shallowRef<string[]>()
export const shapes = shallowRef<Shapes>()
const loading = new Map<string, Promise<void>>()
function load<T>(name: string, into: ShallowRef<T | undefined>, parse: (file: string) => T): Promise<void> {
  if (into.value) return Promise.resolve()
  const going = loading.get(name) ?? fetch(`${import.meta.env.BASE_URL}quran/${name}`)
    .then(r => r.ok ? r.text() : Promise.reject(new Error(String(r.status))))
    .then(file => { into.value = parse(file) })
    // If it failed, it can be tried again.
    .finally(() => loading.delete(name))
  loading.set(name, going)
  return going
}
export const loadArabic = () => load('arabic.txt', arabic, parseArabic)
export const loadTranslation = () => load('uzbek.txt', translation, parseTranslation)
export const loadColours = () => load('tajweed.txt', colours, parseColours)
export const loadShapes = () => load('shapes.json', shapes, parseShapes)
