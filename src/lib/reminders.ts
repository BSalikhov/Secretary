import { computed, shallowRef, watch, type Ref } from 'vue'
import { books, currentBook, placeIn, readDayId } from './books'
import { say } from './bookText'
import { dayNumber, keyOf, shift } from './dates'
import { fastId, fastMark, ramadanOf } from './fasting'
import { deadlines } from './fplDeadlines'
import { language, t } from './i18n'
import { PRAYERS, prayerSettings, prayerTimes, slotOf, timeText, type Prayer } from './prayer'
import { getState, put, records } from './store'
import { api, syncStatus } from './sync'

export interface ReminderOptions {
  /** When a prayer begins. */
  start: boolean
  /** Minutes before its time ends, if it is not marked. 0 is never. */
  before: number
  prayers: Prayer[]
  /** In Ramadan, minutes before Fajr. 0 is never. */
  suhoor: number
  /** In Ramadan, when it is time to break the fast. */
  sunset: boolean
}
const OPTIONS = 'prayer:reminders'
export const reminderOptions = computed<ReminderOptions>(() => {
  const r = getState().records[OPTIONS] as Partial<ReminderOptions> & { deleted?: boolean } | undefined
  const o = r && !r.deleted ? r : {}
  return { start: o.start ?? true, before: o.before ?? 30, prayers: o.prayers ?? [...PRAYERS], suhoor: o.suhoor ?? 60, sunset: o.sunset ?? true }
})
export const saveReminderOptions = (o: Partial<ReminderOptions>) => put({ id: OPTIONS, type: 'prayerReminders', ...o })

interface Reminder { at: number; until: number; title: string; body: string; tag: string; unless?: string; /** What a tap opens. Without it, prayers. */ open?: string }
/** What a device can be reminded of. Each is turned on by itself. */
const TOPIC_NAMES = ['prayer', 'books', 'football'] as const
export type Topic = typeof TOPIC_NAMES[number]
const READING = 'book:reminder'
export const readingReminder = computed(() => {
  const r = records.value[READING]
  return { time: r && !r.deleted && /^([01]\d|2[0-3]):[0-5]\d$/.test(String(r.time)) ? String(r.time) : '21:30' }
})
export const saveReadingReminder = (time: string) => put({ id: READING, type: 'bookReminder', time })

export { readDeadlines } from './fplDeadlines'
const DEADLINE = 'fpl:reminder'
/** Before a football deadline: at 20:00 on the evening before, and two hours before. */
export const deadlineReminder = computed(() => {
  const r = records.value[DEADLINE], o = r && !r.deleted ? r : {} as { evening?: unknown; hours?: unknown }
  return { evening: o.evening !== false, hours: o.hours !== false }
})
export const saveDeadlineReminder = (o: { evening?: boolean; hours?: boolean }) => put({ id: DEADLINE, type: 'fplReminder', ...o })

/** The app sends this many days ahead, each time it is opened on a new day. */
const DAYS = 30
const MIN = 60_000

/** Days of Ramadan in the plan, without those marked as missed or left out. */
function fastingDays(now: Date): string[] {
  const today = keyOf('day', now)
  return Array.from({ length: DAYS + 1 }, (_, i) => shift('day', today, i - 1))
    .filter(d => ramadanOf(d) && !['missed', 'out'].includes(fastMark(d) ?? ''))
}

const cut = (s: string, max: number) => s.length > max ? `${s.slice(0, max - 1)}…` : s
/** The same words on each day: saving a page sends a new plan. */
function readingText(): Pick<Reminder, 'title' | 'body'> | undefined {
  const text = t.value.books.remind, b = currentBook(), next = b ?? books().find(x => x.state === 'next')
  if (!next) return
  if (!b) return { title: cut(next.title, 200), body: text.next }
  const place = placeIn(b), stopped = say(text.stopped, b.unit, place)
  return { title: cut(b.title, 200), body: cut(b.note && b.noteAt === place ? `${stopped}: ${b.note}` : `${stopped}.`, 400) }
}
function readingSchedule(now: Date): Reminder[] {
  const text = readingText(), [h, m] = readingReminder.value.time.split(':').map(Number)
  if (!text) return []
  return Array.from({ length: DAYS + 1 }, (_, n) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + n, h, m), at = d.getTime()
    return { ...text, at, until: at + 180 * MIN, tag: 'books', unless: readDayId(keyOf('day', d)), open: '#/books' }
  }).filter(r => r.at > now.getTime()).slice(0, DAYS)
}

function footballSchedule(now: Date): Reminder[] {
  const { evening, hours } = deadlineReminder.value, text = t.value.fantasy.remind, end = now.getTime() + DAYS * 1440 * MIN
  return deadlines.value.filter(([, at]) => at < end).flatMap(([gw, until]) => {
    const d = new Date(until), night = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 20).getTime(), time = clockText(d)
    const common = { until, tag: 'football', open: '#/fantasy', title: text.soon(gw) }
    return [...evening ? [{ ...common, at: night, body: text.tomorrow(time) }] : [], ...hours ? [{ ...common, at: until - 120 * MIN, body: text.today(time) }] : []]
  }).filter(r => r.at > now.getTime())
}
/** In the device's own time zone: the deadline is a moment, not a place. */
const clockText = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`

/** Everything to send from now on. The server adds nothing: it knows neither the times nor the language. */
export const schedule = (now: Date, topics: Topic[] = ['prayer']): Reminder[] =>
  [...topics.includes('prayer') ? prayerSchedule(now) : [], ...topics.includes('books') ? readingSchedule(now) : [], ...topics.includes('football') ? footballSchedule(now) : []].sort((a, b) => a.at - b.at)
function prayerSchedule(now: Date): Reminder[] {
  const { start, before, prayers, suhoor, sunset } = reminderOptions.value, text = t.value.prayer.remind
  const out: Reminder[] = []
  const today = keyOf('day', now), fasting = new Set(fastingDays(now))
  // They share tags with Fajr and Maghrib, so that each later reminder replaces them on screen.
  for (const day of fasting) {
    const times = prayerTimes(day), r = ramadanOf(day)!
    if (!times) continue
    const fajr = times.fajr.getTime(), isha = times.isha.getTime()
    if (suhoor) out.push({ at: fajr - suhoor * MIN, until: fajr, tag: `${day}:fajr`, unless: fastId(day), title: text.suhoorTitle(timeText(times.fajr)), body: text.suhoorBody(suhoor, dayNumber(day) - dayNumber(r.start) + 1, r.days) })
    if (sunset) out.push({ at: times.maghrib.getTime(), until: isha, tag: `${day}:maghrib`, title: text.sunsetTitle(timeText(times.maghrib)), body: text.sunsetBody(t.value.prayer.names.maghrib, timeText(times.isha)) })
  }
  for (let n = -1; n < DAYS; n++) {
    const day = shift('day', today, n)
    for (const p of prayers) {
      const s = slotOf(day, p)
      if (!s) continue
      const name = t.value.prayer.names[p], tag = `${day}:${p}`, until = s.end.getTime()
      // At sunset in Ramadan, the reminder to break the fast is enough.
      if (start && !(p === 'maghrib' && sunset && fasting.has(day))) out.push({ at: s.start.getTime(), until, tag, title: text.startTitle(name, timeText(s.start)), body: text.startBody(timeText(s.end)) })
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
  return out.map(r => ({ ...r, at: Math.round(r.at), until: Math.round(r.until) })).filter(r => r.at > now.getTime())
}

/** What stands between this device and its reminders. */
export type ReminderState = 'needsServer' | 'install' | 'unsupported' | 'needsSync' | 'denied' | 'off' | 'on'
/** For prayers and fasting. */
export const reminderState = shallowRef<ReminderState>('off')
export const readingState = shallowRef<ReminderState>('off')
export const footballState = shallowRef<ReminderState>('off')

const SENT = 'secretary.reminders'
/** The plan the server has, in short. Empty when reminders are off here. */
const sent = () => localStorage.getItem(SENT) ?? ''
const remember = (s: string) => { try { localStorage.setItem(SENT, s) } catch { /* It is sent again next time. */ } }

const TOPICS = 'secretary.reminderTopics'
/** Devices from before there was a choice had prayers only. */
function topics(): Topic[] {
  const saved = localStorage.getItem(TOPICS)
  return saved === null ? sent() ? ['prayer'] : [] : saved.split(',').filter((x): x is Topic => TOPIC_NAMES.includes(x as Topic))
}

const isApple = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
const isInstalled = () => !!globalThis.matchMedia?.('(display-mode: standalone)').matches
/** On an iPhone in the browser, where an installed app would keep its own data. */
export const needsInstalling = () => isApple() && !isInstalled()
const subscriptionNow = async () => (await navigator.serviceWorker.ready).pushManager.getSubscription()

export async function checkReminders() {
  const device = await find(), on = topics()
  const of = (topic: Topic) => device === 'on' && !on.includes(topic) ? 'off' : device
  reminderState.value = of('prayer')
  readingState.value = of('books')
  footballState.value = of('football')
}
async function find(): Promise<ReminderState> {
  if (import.meta.env.VITE_NO_SERVER) return 'needsServer'
  if (!('PushManager' in globalThis) || !('Notification' in globalThis) || !('serviceWorker' in navigator)) return isApple() && !isInstalled() ? 'install' : 'unsupported'
  if (!syncStatus.value.on) return 'needsSync'
  if (Notification.permission === 'denied') return 'denied'
  return sent() && await subscriptionNow() ? 'on' : 'off'
}

const fingerprint = (now: Date, on: Topic[]) => JSON.stringify([keyOf('day', now), language.value, prayerSettings(), reminderOptions.value, fastingDays(now),
  ...on.includes('books') ? [on, readingReminder.value, readingText()] : [], ...on.includes('football') ? [on, deadlineReminder.value, deadlines.value] : []])
async function upload(sub: PushSubscription, now: Date, on = topics()) {
  const plan = fingerprint(now, on)
  await api('/api/push', { subscription: sub.toJSON(), reminders: schedule(now, on) })
  try { localStorage.setItem(TOPICS, on.join()) } catch { /* Then it is as before: prayers. */ }
  remember(plan)
}

const bytes = (s: string) => Uint8Array.from(atob(s.replaceAll('-', '+').replaceAll('_', '/')), c => c.charCodeAt(0))
const same = (a: ArrayBuffer | null | undefined, b: Uint8Array) => !!a && a.byteLength === b.length && new Uint8Array(a).every((x, i) => x === b[i])

/** Call it straight from a tap: iPhones allow the question only then. */
export async function turnOn(now: Date, topic: Topic = 'prayer') {
  const permission = await Notification.requestPermission()
  try {
    if (permission !== 'granted') return
    const { pushManager } = await navigator.serviceWorker.ready
    const key = bytes((await api('/api/push')).key)
    let sub = await pushManager.getSubscription()
    // A subscription made for another server's key would be refused.
    if (sub && !same(sub.options.applicationServerKey, key)) { await sub.unsubscribe(); sub = null }
    sub ??= await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
    await upload(sub, now, [...new Set([...topics(), topic])])
  } finally {
    await checkReminders()
  }
}
/** `all` is for signing out. */
export async function turnOff(now: Date, topic: Topic | 'all' = 'prayer') {
  const sub = await subscriptionNow(), left = topic === 'all' ? [] : topics().filter(x => x !== topic)
  if (sub && left.length) {
    await upload(sub, now, left)
    return checkReminders()
  }
  localStorage.removeItem(SENT)
  localStorage.removeItem(TOPICS)
  if (sub) {
    const { endpoint } = sub
    await sub.unsubscribe()
    // If this fails, the push service tells the server that the device is gone.
    await api('/api/push/remove', { endpoint }).catch(() => {})
  }
  await checkReminders()
}
export async function sendTest({ testTitle, testBody } = t.value.prayer.remind as { testTitle: string; testBody: string }) {
  const sub = await subscriptionNow()
  if (sub) await api('/api/push/test', { endpoint: sub.endpoint, title: testTitle, body: testBody })
}

/** Keeps the server's plan up to date while reminders are on. */
export async function refreshReminders(now: Date) {
  await checkReminders()
  if (![reminderState.value, readingState.value, footballState.value].includes('on') || sent() === fingerprint(now, topics())) return
  const sub = await subscriptionNow()
  // Without a connection it is tried again in a minute, or when the app is next opened.
  if (sub) await upload(sub, now).catch(() => {})
}
export function startReminders(now: Ref<Date>) {
  // A tapped notification opens its page in an open app.
  navigator.serviceWorker?.addEventListener('message', (e) => { if (typeof e.data?.open === 'string') location.hash = e.data.open })
  let timer: ReturnType<typeof setTimeout> | undefined
  watch([now, language, reminderOptions, () => JSON.stringify([prayerSettings(), fastingDays(now.value), readingReminder.value, readingText(), deadlineReminder.value, deadlines.value]), () => syncStatus.value.on], () => {
    clearTimeout(timer)
    timer = setTimeout(() => void refreshReminders(now.value), 1000)
  }, { immediate: true })
}
