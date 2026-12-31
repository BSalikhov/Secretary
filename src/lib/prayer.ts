import { CalculationMethod, Coordinates, Madhab, PrayerTimes, type CalculationParameters } from 'adhan'
import { keyOf, rangeOf, shift } from './dates'
import { getState, put, undoPoint } from './store'

export const PRAYERS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const
export type Prayer = typeof PRAYERS[number]
/** "late": prayed the same day after its time. "madeup": was missed, prayed later. */
export type Mark = 'ontime' | 'late' | 'missed' | 'madeup'
export type Times = Record<Prayer | 'sunrise', Date>

/** Latitude, longitude, time zone, country. Names are in the texts. */
export const CITIES: Record<string, [number, number, string, string]> = {
  tashkent: [41.2995, 69.2401, 'Asia/Tashkent', 'UZ'], samarkand: [39.6542, 66.9597, 'Asia/Samarkand', 'UZ'],
  bukhara: [39.7681, 64.4556, 'Asia/Samarkand', 'UZ'], andijan: [40.7821, 72.3442, 'Asia/Tashkent', 'UZ'],
  namangan: [40.9983, 71.6726, 'Asia/Tashkent', 'UZ'], fergana: [40.3842, 71.7843, 'Asia/Tashkent', 'UZ'],
  kokand: [40.5286, 70.9425, 'Asia/Tashkent', 'UZ'], jizzakh: [40.1158, 67.8422, 'Asia/Samarkand', 'UZ'],
  gulistan: [40.4897, 68.7842, 'Asia/Tashkent', 'UZ'], navoi: [40.0844, 65.3792, 'Asia/Samarkand', 'UZ'],
  karshi: [38.8606, 65.7891, 'Asia/Samarkand', 'UZ'], termez: [37.2242, 67.2783, 'Asia/Samarkand', 'UZ'],
  urgench: [41.5500, 60.6333, 'Asia/Samarkand', 'UZ'], nukus: [42.4531, 59.6103, 'Asia/Samarkand', 'UZ'],
  mecca: [21.4225, 39.8262, 'Asia/Riyadh', 'SA'], medina: [24.4672, 39.6112, 'Asia/Riyadh', 'SA'],
  almaty: [43.2220, 76.8512, 'Asia/Almaty', 'KZ'], astana: [51.1694, 71.4491, 'Asia/Almaty', 'KZ'],
  bishkek: [42.8746, 74.5698, 'Asia/Bishkek', 'KG'], dushanbe: [38.5598, 68.7870, 'Asia/Dushanbe', 'TJ'],
  ashgabat: [37.9601, 58.3261, 'Asia/Ashgabat', 'TM'], moscow: [55.7558, 37.6173, 'Europe/Moscow', 'RU'],
  petersburg: [59.9311, 30.3609, 'Europe/Moscow', 'RU'], kazan: [55.7963, 49.1088, 'Europe/Moscow', 'RU'],
  istanbul: [41.0082, 28.9784, 'Europe/Istanbul', 'TR'], dubai: [25.2048, 55.2708, 'Asia/Dubai', 'AE'],
  doha: [25.2854, 51.5310, 'Asia/Qatar', 'QA'], cairo: [30.0444, 31.2357, 'Africa/Cairo', 'EG'],
  karachi: [24.8607, 67.0011, 'Asia/Karachi', 'PK'], delhi: [28.6139, 77.2090, 'Asia/Kolkata', 'IN'],
  kualalumpur: [3.1390, 101.6869, 'Asia/Kuala_Lumpur', 'MY'], jakarta: [-6.2088, 106.8456, 'Asia/Jakarta', 'ID'],
  seoul: [37.5665, 126.9780, 'Asia/Seoul', 'KR'], london: [51.5074, -0.1278, 'Europe/London', 'GB'],
  berlin: [52.5200, 13.4050, 'Europe/Berlin', 'DE'], paris: [48.8566, 2.3522, 'Europe/Paris', 'FR'],
  newyork: [40.7128, -74.0060, 'America/New_York', 'US'],
}

function angles(fajr: number, isha: number, maghribAfterSunset = 0): CalculationParameters {
  const p = CalculationMethod.Other()
  p.fajrAngle = fajr
  p.ishaAngle = isha
  p.methodAdjustments.maghrib = maghribAfterSunset
  return p
}
export const METHODS = {
  // Fitted to a published Tashkent timetable in midwinter and midsummer; see the tests.
  uzbekistan: () => angles(15.5, 15.5, 4),
  mwl: CalculationMethod.MuslimWorldLeague,
  russia: () => angles(16, 15),
  turkey: CalculationMethod.Turkey,
  ummalqura: CalculationMethod.UmmAlQura,
  dubai: CalculationMethod.Dubai,
  qatar: CalculationMethod.Qatar,
  egypt: CalculationMethod.Egyptian,
  karachi: CalculationMethod.Karachi,
  singapore: CalculationMethod.Singapore,
  moonsighting: CalculationMethod.MoonsightingCommittee,
  isna: CalculationMethod.NorthAmerica,
} satisfies Record<string, () => CalculationParameters>
export type Method = keyof typeof METHODS

const BY_COUNTRY: Record<string, Method> = {
  UZ: 'uzbekistan', RU: 'russia', TR: 'turkey', SA: 'ummalqura', AE: 'dubai', QA: 'qatar', EG: 'egypt',
  PK: 'karachi', IN: 'karachi', MY: 'singapore', ID: 'singapore', US: 'moonsighting',
}
const HANAFI = ['UZ', 'KZ', 'KG', 'TJ', 'TM', 'PK', 'IN']
export const defaultsFor = (country: string): { method: Method; hanafi: boolean } =>
  ({ method: BY_COUNTRY[country] ?? 'mwl', hanafi: HANAFI.includes(country) })

export interface Place { city?: string; lat?: number; lng?: number; tz?: string }
export interface PrayerSettings {
  place?: Place
  method: Method
  hanafi: boolean
  /** Minutes added to match the owner's mosque. */
  adjust: Partial<Record<Prayer, number>>
}
const SETTINGS = 'prayer:settings'
export function prayerSettings(): PrayerSettings {
  const r = getState().records[SETTINGS] as Partial<PrayerSettings> & { deleted?: boolean } | undefined
  const s = r && !r.deleted ? r : {}
  return { place: s.place, method: s.method && s.method in METHODS ? s.method : 'mwl', hanafi: !!s.hanafi, adjust: s.adjust ?? {} }
}
export const saveSettings = (s: Partial<PrayerSettings>) => put({ id: SETTINGS, type: 'prayerSettings', ...s })

/** Settings for a position. It is rounded to about a kilometre: enough for the times, and more private. */
export function placeFrom(lat: number, lng: number, tz: string): { settings: Partial<PrayerSettings> } {
  const near = (c: [number, number, string, string]) => (c[0] - lat) ** 2 + ((c[1] - lng) * Math.cos(lat * Math.PI / 180)) ** 2
  const nearest = Object.values(CITIES).reduce((a, b) => near(b) < near(a) ? b : a)
  const round = (n: number) => Math.round(n * 100) / 100
  return { settings: { place: { lat: round(lat), lng: round(lng), tz }, ...defaultsFor(nearest[3]) } }
}
function position(): { lat: number; lng: number; tz: string } | undefined {
  const { place } = prayerSettings()
  const city = place?.city ? CITIES[place.city] : undefined
  if (city) return { lat: city[0], lng: city[1], tz: city[2] }
  return place?.lat !== undefined && place.lng !== undefined && place.tz ? { lat: place.lat, lng: place.lng, tz: place.tz } : undefined
}

/** Undefined when no place is set, or the sun allows no times there. */
export function prayerTimes(day: string): Times | undefined {
  const at = position()
  if (!at) return
  const { method, hanafi, adjust } = prayerSettings()
  const params = METHODS[method]()
  params.madhab = hanafi ? Madhab.Hanafi : Madhab.Shafi
  Object.assign(params.adjustments, adjust)
  const t = new PrayerTimes(new Coordinates(at.lat, at.lng), rangeOf('day', day)[0], params)
  const times = { fajr: t.fajr, sunrise: t.sunrise, dhuhr: t.dhuhr, asr: t.asr, maghrib: t.maghrib, isha: t.isha }
  return Object.values(times).some(d => Number.isNaN(d.getTime())) ? undefined : times
}
/** The time at the place, which may not be the device's. */
export const timeText = (d: Date) =>
  d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: position()?.tz })
/** Hours since midnight at the place, with a fraction. */
export const hourOf = (d: Date) => { const [h, m] = timeText(d).split(':'); return Number(h) + Number(m) / 60 }

export interface Slot { day: string; prayer: Prayer; start: Date; end: Date }
export function slotOf(day: string, prayer: Prayer): Slot | undefined {
  const t = prayerTimes(day)
  if (!t) return
  const end = { fajr: t.sunrise, dhuhr: t.asr, asr: t.maghrib, maghrib: t.isha, isha: prayerTimes(shift('day', day, 1))?.fajr }[prayer]
  return end && { day, prayer, start: t[prayer], end }
}
export function statusOf(day: string, prayer: Prayer, now: Date): 'upcoming' | 'current' | 'past' {
  const s = slotOf(day, prayer)
  if (!s) return day > keyOf('day', now) ? 'upcoming' : 'past'
  return now < s.start ? 'upcoming' : now < s.end ? 'current' : 'past'
}
/** From yesterday's Isha, which lasts past midnight, to tomorrow. */
function slotsAround(now: Date): Slot[] {
  const today = keyOf('day', now)
  return [-1, 0, 1].flatMap(n => PRAYERS.map(p => slotOf(shift('day', today, n), p))).filter(s => !!s)
}
export const currentPrayer = (now: Date) => slotsAround(now).find(s => s.start <= now && now < s.end)
export const nextPrayer = (now: Date) => slotsAround(now).find(s => s.start > now)

// One record for each prayer, so that marks made on two devices never replace each other.
const idOf = (day: string, prayer: Prayer) => `prayer:${day}:${prayer}`
export function markOf(day: string, prayer: Prayer): Mark | undefined {
  const r = getState().records[idOf(day, prayer)]
  return r && !r.deleted ? r.mark as Mark : undefined
}
export function setMark(day: string, prayer: Prayer, mark: Mark | undefined) {
  put(mark ? { id: idOf(day, prayer), type: 'prayer', day, prayer, mark } : { id: idOf(day, prayer), type: 'prayer', deleted: true })
}

const EARLIER = 'prayer:earlier'
/** Prayers missed before the app was used, as typed in. */
export function earlier(prayer: Prayer): number {
  const r = getState().records[EARLIER]
  return r && !r.deleted ? Number(r[prayer]) || 0 : 0
}
export const setEarlier = (prayer: Prayer, n: number) =>
  put({ id: EARLIER, type: 'prayerEarlier', [prayer]: Math.max(0, Math.trunc(n) || 0) })

const missedDays = (prayer: Prayer): string[] => Object.values(getState().records)
  .filter(r => r.type === 'prayer' && !r.deleted && r.prayer === prayer && r.mark === 'missed').map(r => r.day as string).sort()
export const owed = () => Object.fromEntries(PRAYERS.map(p => [p, missedDays(p).length + earlier(p)])) as Record<Prayer, number>

/** Returns undo. */
export function makeUpOne(prayer: Prayer): () => void {
  const [oldest] = missedDays(prayer)
  const undo = undoPoint([oldest ? idOf(oldest, prayer) : EARLIER])
  if (oldest) setMark(oldest, prayer, 'madeup')
  else if (earlier(prayer)) setEarlier(prayer, earlier(prayer) - 1)
  else return () => {}
  return undo
}

const allOnTime = (day: string) => PRAYERS.every(p => markOf(day, p) === 'ontime')
/** Days in a row with all five on time. Today counts once it is complete. */
export function streak(today: string): number {
  let day = allOnTime(today) ? today : shift('day', today, -1), n = 0
  while (allOnTime(day)) { n++; day = shift('day', day, -1) }
  return n
}
export type Tally = Record<Prayer, { ontime: number; missed: number; marked: number }>
export function tally(month: string): Tally {
  const out = Object.fromEntries(PRAYERS.map(p => [p, { ontime: 0, missed: 0, marked: 0 }])) as Tally
  for (const r of Object.values(getState().records)) {
    if (r.type !== 'prayer' || r.deleted || !String(r.day).startsWith(month)) continue
    const c = out[r.prayer as Prayer]
    if (!c) continue
    c.marked++
    if (r.mark === 'ontime') c.ontime++
    if (r.mark === 'missed' || r.mark === 'madeup') c.missed++
  }
  return out
}
