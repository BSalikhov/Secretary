import { shallowRef } from 'vue'
import { keyOf } from '../lib/dates'
import { t, language } from '../lib/i18n'
import { place, readTo, toggleSaved, isSaved, todaysPart, type By } from '../lib/quran'
import { NAMES, numberOf, partOf, surahOf } from '../lib/quranMap'
import { now, showToast } from './state'

export const nameOf = (surah: number) => NAMES[language.value][surah - 1]!
/** "Al-Baqarah, verse 142" */
export const placeText = (at: number) => t.value.quran.verse(nameOf(surahOf(at)), numberOf(at))
export const linkTo = (at: number, by: By = 'surah') => by === 'surah' ? `#/quran/surah/${surahOf(at)}/${numberOf(at)}` : `#/quran/part/${partOf(at)}/${surahOf(at)}:${numberOf(at)}`
export const goOnLink = () => { const p = place(); return p ? linkTo(p.at, p.by) : '#/quran/surah/1' }
export const arabicNumber = (n: number) => String(n).replace(/\d/g, d => String.fromCharCode(0x660 + Number(d)))

const today = () => keyOf('day', now.value)
export const markRead = (at: number) => { const undo = readTo(at, today()); showToast(t.value.quran.savedToast(placeText(at)), undo) }
export const switchSaved = (at: number) => { const had = isSaved(at), undo = toggleSaved(at); showToast(had ? t.value.quran.verseRemoved : t.value.quran.verseSaved, undo) }

/** What the plan says about today, in words. */
export function todayWords() {
  const p = todaysPart(today()), q = t.value.quran
  if (p?.state !== 'reading') return undefined
  return { ...p, title: p.parts === 1 ? q.todayPart(partOf(p.to)) : p.parts ? q.todayParts(p.parts) : q.todayPages(p.pages), upTo: q.upTo(placeText(p.to)) }
}

// How the text looks is kept on each device: a laptop and a phone need different sizes.
const KEY = 'secretary.quran', STEPS = 7
interface Look { tab: 'arabic' | 'translation'; arabic: number; translation: number; /** Letters coloured by the rules of recitation. */ colours: boolean }
function read(): Look {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? '{}'), step = (n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) < STEPS ? n as number : 2
    return { tab: s.tab === 'translation' ? 'translation' : 'arabic', arabic: step(s.arabic), translation: step(s.translation), colours: s.colours !== false }
  } catch { return { tab: 'arabic', arabic: 2, translation: 2, colours: true } }
}
export const textLook = shallowRef(read())
export const rereadLook = () => { textLook.value = read() }
export const LAST_STEP = STEPS - 1
export function setLook(change: Partial<Look>) {
  textLook.value = { ...textLook.value, ...change }
  try { localStorage.setItem(KEY, JSON.stringify(textLook.value)) } catch { /* It lasts until the app is closed. */ }
}
