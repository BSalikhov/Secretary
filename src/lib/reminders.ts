import { computed, shallowRef, watch, type Ref } from 'vue'
import { keyOf, shift } from './dates'
import { language, t } from './i18n'
import { PRAYERS, prayerSettings, slotOf, timeText, type Prayer } from './prayer'
import { getState, put } from './store'
import { api, syncStatus } from './sync'

export interface ReminderOptions {
  /** When a prayer begins. */
  start: boolean
  /** Minutes before its time ends, if it is not marked. 0 is never. */
  before: number
  prayers: Prayer[]
}
const OPTIONS = 'prayer:reminders'
export const reminderOptions = computed<ReminderOptions>(() => {
  const r = getState().records[OPTIONS] as Partial<ReminderOptions> & { deleted?: boolean } | undefined
  const o = r && !r.deleted ? r : {}
  return { start: o.start ?? true, before: o.before ?? 30, prayers: o.prayers ?? [...PRAYERS] }
})
export const saveReminderOptions = (o: Partial<ReminderOptions>) => put({ id: OPTIONS, type: 'prayerReminders', ...o })

interface Reminder { at: number; until: number; title: string; body: string; tag: string; unless?: string }
/** The app sends this many days ahead, each time it is opened on a new day. */
const DAYS = 30
const MIN = 60_000

/** Everything to send from now on. The server adds nothing: it knows neither the times nor the language. */
export function schedule(now: Date): Reminder[] {
  const { start, before, prayers } = reminderOptions.value, text = t.value.prayer.remind
  const out: Reminder[] = []
  const today = keyOf('day', now)
  for (let n = -1; n < DAYS; n++) {
    const day = shift('day', today, n)
    for (const p of prayers) {
      const s = slotOf(day, p)
      if (!s) continue
      const name = t.value.prayer.names[p], tag = `${day}:${p}`, until = s.end.getTime()
      if (start) out.push({ at: s.start.getTime(), until, tag, title: text.startTitle(name, timeText(s.start)), body: text.startBody(timeText(s.end)) })
      if (!before) continue
      const unless = `prayer:${day}:${p}`
      if (p === 'isha') {
        // Its time lasts until Fajr, when one is asleep. The middle of the night is between sunset and Fajr.
        const sunset = slotOf(day, 'maghrib')!.start.getTime(), middle = (sunset + until) / 2, at = middle - before * MIN
        if (at > s.start.getTime()) out.push({ at, until: middle, tag, unless, title: text.ishaTitle(name), body: text.ishaBody(timeText(new Date(middle))) })
      } else {
        const at = until - before * MIN
        if (at > s.start.getTime()) out.push({ at, until, tag, unless, title: text.endTitle(name, before), body: text.endBody(timeText(s.end)) })
      }
    }
  }
  return out.map(r => ({ ...r, at: Math.round(r.at), until: Math.round(r.until) })).filter(r => r.at > now.getTime()).sort((a, b) => a.at - b.at)
}

/** What stands between this device and its reminders. */
export type ReminderState = 'needsServer' | 'install' | 'unsupported' | 'needsSync' | 'denied' | 'off' | 'on'
export const reminderState = shallowRef<ReminderState>('off')

const SENT = 'secretary.reminders'
/** The plan the server has, in short. Empty when reminders are off here. */
const sent = () => localStorage.getItem(SENT) ?? ''
const remember = (s: string) => { try { localStorage.setItem(SENT, s) } catch { /* It is sent again next time. */ } }

const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
const isInstalled = () => !!globalThis.matchMedia?.('(display-mode: standalone)').matches
const subscriptionNow = async () => (await navigator.serviceWorker.ready).pushManager.getSubscription()

export async function checkReminders() {
  reminderState.value = await find()
}
async function find(): Promise<ReminderState> {
  if (import.meta.env.VITE_NO_SERVER) return 'needsServer'
  if (!('PushManager' in globalThis) || !('Notification' in globalThis) || !('serviceWorker' in navigator)) return isApple() && !isInstalled() ? 'install' : 'unsupported'
  if (!syncStatus.value.on) return 'needsSync'
  if (Notification.permission === 'denied') return 'denied'
  return sent() && await subscriptionNow() ? 'on' : 'off'
}

const fingerprint = (now: Date) => JSON.stringify([keyOf('day', now), language.value, prayerSettings(), reminderOptions.value])
async function upload(sub: PushSubscription, now: Date) {
  const plan = fingerprint(now)
  await api('/api/push', { subscription: sub.toJSON(), reminders: schedule(now) })
  remember(plan)
}

const bytes = (s: string) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))
const same = (a: ArrayBuffer | null | undefined, b: Uint8Array) => !!a && a.byteLength === b.length && new Uint8Array(a).every((x, i) => x === b[i])

/** Call it straight from a tap: iPhones allow the question only then. */
export async function turnOn(now: Date) {
  const permission = await Notification.requestPermission()
  try {
    if (permission !== 'granted') return
    const { pushManager } = await navigator.serviceWorker.ready
    const key = bytes((await api('/api/push')).key)
    let sub = await pushManager.getSubscription()
    // A subscription made for another server's key would be refused.
    if (sub && !same(sub.options.applicationServerKey, key)) { await sub.unsubscribe(); sub = null }
    sub ??= await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
    await upload(sub, now)
  } finally {
    await checkReminders()
  }
}
export async function turnOff() {
  localStorage.removeItem(SENT)
  const sub = await subscriptionNow()
  if (sub) {
    const { endpoint } = sub
    await sub.unsubscribe()
    // If this fails, the push service tells the server that the device is gone.
    await api('/api/push/remove', { endpoint }).catch(() => {})
  }
  await checkReminders()
}
export async function sendTest() {
  const sub = await subscriptionNow()
  const { testTitle, testBody } = t.value.prayer.remind
  if (sub) await api('/api/push/test', { endpoint: sub.endpoint, title: testTitle, body: testBody })
}

/** Keeps the server's plan up to date while reminders are on. */
export async function refreshReminders(now: Date) {
  await checkReminders()
  if (reminderState.value !== 'on' || sent() === fingerprint(now)) return
  const sub = await subscriptionNow()
  // Without a connection it is tried again in a minute, or when the app is next opened.
  if (sub) await upload(sub, now).catch(() => {})
}
export function startReminders(now: Ref<Date>) {
  // A tapped notification brings an open app to the prayers.
  navigator.serviceWorker?.addEventListener('message', (e) => { if (typeof e.data?.open === 'string') location.hash = e.data.open })
  let timer: ReturnType<typeof setTimeout> | undefined
  watch([now, language, reminderOptions, () => JSON.stringify(prayerSettings()), () => syncStatus.value.on], () => {
    clearTimeout(timer)
    timer = setTimeout(() => void refreshReminders(now.value), 1000)
  }, { immediate: true })
}
