import { shallowRef } from 'vue'
import { keyOf } from './dates'
import { prayerTimes } from './prayer'

export const PHASES = ['dawn', 'day', 'dusk', 'night'] as const
export type Phase = typeof PHASES[number]
export type Look = Phase | 'auto'

const KEY = 'secretary.look'
const isLook = (s: string | null): s is Look => s === 'auto' || PHASES.includes(s as Phase)
const saved = localStorage.getItem(KEY)
/** The sky chosen on this device. "auto" follows the time of day. */
export const look = shallowRef<Look>(isLook(saved) ? saved : 'auto')
export function setLook(l: Look) {
  look.value = l
  try { localStorage.setItem(KEY, l) } catch { /* It lasts until the app is closed. */ }
}

const dark = globalThis.matchMedia?.('(prefers-color-scheme: dark)')
export const darkDevice = shallowRef(!!dark?.matches)
dark?.addEventListener?.('change', e => { darkDevice.value = e.matches })

const HOUR = 3_600_000
/** When the sun does what. Without a place, as on a day in spring. */
function sun(now: Date) {
  const t = prayerTimes(keyOf('day', now))
  if (t) return { first: t.fajr, rise: t.sunrise, set: t.maghrib, last: t.isha }
  const at = (h: number) => new Date(now.getFullYear(), now.getMonth(), now.getDate(), h)
  return { first: at(5), rise: at(6), set: at(18), last: at(20) }
}
export function phaseOf(now: Date): Phase {
  const s = sun(now), ms = now.getTime()
  if (ms < s.first.getTime() || ms >= s.last.getTime()) return 'night'
  if (ms < s.rise.getTime() + 1.5 * HOUR) return 'dawn'
  return ms < s.set.getTime() - 1.25 * HOUR ? 'day' : 'dusk'
}
/** Where the sun or the moon stands in the scene, in its units. To the right of the summit, as the greeting is on the left. */
export function sunAt(now: Date): { x: number; y: number; moon: boolean } {
  const s = sun(now), part = (now.getTime() - s.rise.getTime()) / (s.set.getTime() - s.rise.getTime())
  const moon = part < 0 || part > 1
  // At night the moon takes the same way, a little lower.
  const night = ((now.getTime() - s.set.getTime()) / HOUR + 24) % 24 / 13
  const p = Math.min(1, Math.max(0, moon ? night : part))
  return { x: Math.round(770 + 130 * p), y: Math.round(330 - (moon ? 140 : 150) * Math.sin(Math.PI * p)), moon }
}
