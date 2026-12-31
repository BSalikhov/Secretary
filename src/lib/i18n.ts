import { computed, shallowRef } from 'vue'
import { en, type Texts } from './texts/en'
import { ru } from './texts/ru'
import { uz } from './texts/uz'

/** Each language by its own name, so it can be found from any other. */
export const LANGUAGES = { en: 'English', ru: 'Русский', uz: 'Özbekça' } as const
export type Language = keyof typeof LANGUAGES
export const texts: Record<Language, Texts> = { en, ru, uz }

const KEY = 'secretary.language'
const known = (c: string): c is Language => Object.hasOwn(LANGUAGES, c)

/** The first language the app has, from codes such as "ru-RU". */
export const matchLanguage = (codes: readonly string[]): Language =>
  codes.map(c => c.split('-')[0]!.toLowerCase()).find(known) ?? 'en'
const deviceLanguage = () => matchLanguage(globalThis.navigator?.languages ?? [])
export function readChoice(): Language | '' {
  const c = localStorage.getItem(KEY) ?? ''
  return known(c) ? c : ''
}

/** What was chosen in Settings. Empty means the device's language. */
export const choice = shallowRef(readChoice())
const device = shallowRef(deviceLanguage())
export const language = computed(() => choice.value || device.value)
/** Every text of the app, in the current language. */
export const t = computed(() => texts[language.value])

export function setLanguage(c: Language | '') {
  choice.value = c
  try { localStorage.setItem(KEY, c) } catch { /* Storage is full: it lasts until the app is closed. */ }
}
globalThis.addEventListener?.('languagechange', () => { device.value = deviceLanguage() })
globalThis.addEventListener?.('storage', e => {
  if ((e as StorageEvent).key === KEY) choice.value = readChoice()
})

/** An error whose message follows the language, even while it is on screen. */
export class AppError extends Error {
  constructor(readonly key: keyof Texts['errors'], readonly detail = 0) {
    super()
    Object.defineProperty(this, 'message', { get: () => {
      const text = t.value.errors[key]
      return typeof text === 'string' ? text : text(detail)
    } })
  }
}
