import { onMounted, watch } from 'vue'
import { expected, rightShare, type Advice, type Reason } from '../lib/fplAdvice'
import { fpl, loadFpl, next, points, record, squad } from '../lib/fpl'
import type { Player } from '../lib/fplData'
import { keyOf, relative } from '../lib/dates'
import { t } from '../lib/i18n'
import { syncStatus } from '../lib/sync'
import { now, showToast } from './state'

/** Loads what is missing or old, now and while the screen is open. */
export function useFpl(wanted = () => true) {
  const load = () => { if (wanted()) void loadFpl(now.value.getTime()) }
  onMounted(load)
  watch([now, () => syncStatus.value.on], load)
}
export const player = (id: number): Player | undefined => fpl.value.league?.players[id]
export const nameOf = (id: number) => player(id)?.name ?? '?'
export const clubCode = (club: number) => fpl.value.league?.clubs[club]?.code ?? '?'
export const dec = (n: number) => t.value.fantasy.dec(Math.abs(n) < .05 ? 0 : n)
/** With a plus or a real minus sign. */
export const signed = (n: number) => `${n >= .05 ? '+' : n <= -.05 ? '−' : ''}${t.value.fantasy.dec(Math.abs(n))}`
export const pointsAt = (id: number, k = 0) => points.value?.of(id, next.value!.id + k).total ?? 0
export const inFive = (id: number) => [0, 1, 2, 3, 4].reduce((n, k) => n + pointsAt(id, k), 0)
/** "COV home", both if there are two, or "no match". */
export function matchText(club: number, k = 0): string {
  const list = points.value?.fixture(club, next.value!.id + k) ?? []
  return list.map(m => t.value.fantasy.match(clubCode(m.against), m.home)).join(', ') || t.value.fantasy.noMatch
}
const two = (n: number) => String(n).padStart(2, '0')
export const clock = (ms: number) => { const d = new Date(ms); return `${two(d.getHours())}:${two(d.getMinutes())}` }
/** "Today, 23:30", in the device's own time. */
export const dayAndTime = (ms: number) => t.value.fantasy.at(relative('day', keyOf('day', new Date(ms)), now.value), clock(ms))
export function leftText(ms: number): string {
  const min = Math.max(0, Math.ceil((ms - now.value.getTime()) / 60_000))
  return t.value.fantasy.left(Math.floor(min / 1440), Math.floor(min % 1440 / 60), min % 60)
}
export function reasonText(r: Reason): string {
  const why = t.value.fantasy.why, price = t.value.fantasy.price
  switch (r.why) {
    case 'injured': return why.injured(nameOf(r.id), Math.round(r.chance * 100))
    case 'starts': case 'bench': return why[r.why](nameOf(r.id), r.starts, r.weeks)
    case 'points': return why.points(nameOf(r.id), dec(r.points), dec(r.points - r.less))
    case 'cheaper': case 'dearer': return why[r.why](nameOf(r.id), price(r.by))
    case 'popular': return why.popular(nameOf(r.id), Math.round(r.owned))
    case 'back': { const d = r.on ? new Date(r.on) : undefined; return why.back(nameOf(r.id), d && t.value.dayMonth(new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))) }
    case 'hit': case 'luck': return why[r.why]()
    case 'soon': return why.soon()
    default: return why[r.why](nameOf(r.id))
  }
}
export function adviceTitle(a: Advice): string {
  const text = t.value.fantasy
  if (a.kind === 'move') return text.move(nameOf(a.out), nameOf(a.in))
  if (a.kind === 'swap') return text.swap(nameOf(a.in), nameOf(a.out))
  if (a.kind === 'chip') return text.useChip(text.chips[a.chip])
  return a.id === a.was ? text.keepCaptain(nameOf(a.id)) : text.newCaptain(nameOf(a.id))
}
/** Out of ten. */
export const sureness = (gap: number) => Math.round(rightShare(gap, record.value) * 10)
export const teamPoints = () => points.value && squad.value ? Math.round(expected(points.value, squad.value)) : 0
/** After something changed: what the team should score now. */
export const sayTeamPoints = (undo: () => void) => showToast(t.value.fantasy.teamNow(teamPoints()), undo)
