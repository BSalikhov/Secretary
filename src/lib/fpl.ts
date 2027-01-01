// The football app's state: FPL's public data with its saved copy, and the person's own records.
import { computed, shallowRef } from 'vue'
import { advise, trackRecord, type Advice } from './fplAdvice'
import { cutFixtures, cutPlayers, cutWeek, nextGameweek, type ChipName, type League, type Week } from './fplData'
import { saveDeadlines } from './fplDeadlines'
import { model } from './fplPoints'
import { cutTeam, pickWeek, squadOf, type Choice, type Move, type TeamData } from './fplTeam'
import { AppError } from './i18n'
import { put, records, undoPoint, type Rec } from './store'
import { api, syncStatus } from './sync'

export { deadlines } from './fplDeadlines'

interface SavedTeam { season: number; at: number; data: TeamData }
interface State { league?: League; team?: SavedTeam; busy: boolean; error?: Error }
export const fpl = shallowRef<State>({ busy: false })
const set = (s: Partial<State>) => { fpl.value = { ...fpl.value, ...s } }
/** The time the advice is for. */
const clock = shallowRef(0)

// The copy is not a record: it is public, large, and the same for everyone. It is kept with the browser's other saved answers.
const STORE = 'secretary-fpl'
const store = () => globalThis.caches?.open(STORE)
async function saved<T>(name: string): Promise<T | undefined> {
  try { return await (await (await store())?.match(`/${name}`))?.json() } catch { return undefined }
}
async function save(name: string, value: unknown) {
  try { await (await store())?.put(`/${name}`, Response.json(value)) } catch { /* It is loaded again next time. */ }
}
let read = false, failedAt = 0
/** Empties it, as when signing out. Without `all`, only what is in memory. */
export async function resetFpl(all = true) {
  round++
  read = false
  failedAt = 0
  arrived = undefined
  running = undefined
  fpl.value = { busy: false }
  if (all) try { await globalThis.caches?.delete(STORE) } catch { /* Nothing was kept. */ }
}

const closed = { 404: 'noTeam', 502: 'fplClosed' } as const
const get = (path: string) => api(`/api/fpl/${path}`, undefined, undefined, closed)
/** While FPL updates, it may answer with something else than data. */
function cut<T>(f: () => T): T { try { return f() } catch { throw new AppError('fplClosed') } }

const MINUTE = 60_000, FRESH = 30 * MINUTE
/** Old enough to ask again, or from before a deadline that has passed. */
const old = (at: number | undefined, now: number) => at === undefined || now - at > FRESH || now < at - MINUTE || !!fpl.value.league?.gameweeks.some(g => g.deadline > at && g.deadline <= now)

/** Gameweeks that arrived before something failed. */
let arrived: Pick<League, 'season' | 'weeks'> | undefined
async function loadLeague(now: number) {
  const [players, list] = await Promise.all([get('players'), get('fixtures')])
  const fresh = cut(() => ({ ...cutPlayers(players, now), fixtures: cutFixtures(list) }))
  const before = [fpl.value.league, arrived].find(x => x?.season === fresh.season), weeks: Record<number, Week> = { ...before?.weeks }
  arrived = { season: fresh.season, weeks }
  const missing = fresh.gameweeks.filter(g => g.done && !weeks[g.id]).map(g => g.id)
  // A few at a time.
  await Promise.all([0, 1, 2].map(async () => { for (let g; (g = missing.shift());) { const raw = await get(`gameweek/${g}`); weeks[g] = cut(() => cutWeek(raw)) } }))
  const league = { ...fresh, weeks }
  set({ league })
  arrived = undefined
  await save('league', league)
  saveDeadlines(fresh.gameweeks.filter(g => g.deadline > now).map(g => [g.id, g.deadline]))
}
async function loadTeam(number: number, season: number, now: number) {
  const history = await get(`history/${number}`), until = cut(() => pickWeek(history))
  if (until === undefined) throw new AppError('teamTooNew')
  const [transfers, picks] = await Promise.all([get(`transfers/${number}`), get(`picks/${number}/${until}`)])
  const team = { season, at: now, data: cut(() => cutTeam(number, history, transfers, picks, until)) }
  set({ team })
  await save('team', team)
}

/** Records change all day, in every app. The advice is worked out again only when these do. */
const same = <T>(f: () => T) => computed<T>(old => { const now = f(); return JSON.stringify(now) === JSON.stringify(old) ? old as T : now })
const TEAM = 'fpl:team'
interface TeamRec extends Rec { number: number; season: number; free?: number; freeGw?: number }
const mine = same(() => { const r = records.value[TEAM] as TeamRec | undefined; return r && !r.deleted ? r : undefined })
/** The team's number. Every season FPL gives a new one. */
export const myNumber = computed(() => { const l = fpl.value.league, r = mine.value; return r && (!l || l.season === r.season) ? r.number : undefined })
export const hadTeam = computed(() => !!mine.value)
export const setTeam = (number: number, season: number) => put({ id: TEAM, type: 'fplTeam', number, season, free: undefined, freeGw: undefined })

let running: Promise<void> | undefined
/** Grows when everything is emptied, so that an answer from before is dropped. */
let round = 0
/** Shows the saved copy at once, then asks FPL if that is old. Problems are in `fpl.error`; the copy stays. */
export function loadFpl(now: number, force = false): Promise<void> {
  clock.value = now
  if (running) return running
  const started = round
  running = (async () => {
    if (!read) {
      const [league, team] = await Promise.all([saved<League>('league'), saved<SavedTeam>('team')])
      if (round !== started) return
      read = true
      set({ league, team })
    }
    if (!syncStatus.value.on) return
    // FPL can be closed for an hour. There is no use in asking every minute.
    if (!force && now - failedAt < 5 * MINUTE && now >= failedAt) return
    const { league, team } = fpl.value, number = myNumber.value
    const needsLeague = force || old(league?.at, now), needsTeam = number !== undefined && (force || team?.data.number !== number || old(team.at, now))
    if (!needsLeague && !needsTeam) return
    set({ busy: true })
    try {
      if (needsLeague) await loadLeague(now)
      // The season may have changed.
      if (needsTeam && myNumber.value !== undefined) await loadTeam(myNumber.value, fpl.value.league!.season, now)
      failedAt = 0
      set({ error: undefined })
    } catch (error) { failedAt = now; set({ error: error as Error }) }
    set({ busy: false })
  })().finally(() => { if (round === started) running = undefined })
  return running
}
/** Takes a number or a link with it, and saves it if there is such a team. */
export async function teamNumber(text: string, now: number) {
  const number = Number(/entry\/(\d{1,10})/.exec(text)?.[1] ?? /^\s*(\d{1,10})\s*$/.exec(text)?.[1])
  if (!number) throw new AppError('noTeamNumber')
  await loadFpl(now)
  const season = fpl.value.league?.season
  if (season === undefined) throw fpl.value.error ?? new AppError('fplClosed')
  await loadTeam(number, season, now)
  setTeam(number, season)
}

export const next = computed(() => fpl.value.league && nextGameweek(fpl.value.league, clock.value))
const ofType = <T>(type: string) => Object.values(records.value).filter(r => r.type === type && !r.deleted && r.season === fpl.value.league?.season) as unknown as (T & Rec)[]
const moves = same(() => ofType<Move>('fplMove'))
const choices = same(() => ofType<Choice & { gw: number }>('fplChoice'))
const choiceFor = (gw: number): Choice => choices.value.find(c => c.gw === gw) ?? {}
/** What was ticked for the next gameweek. */
export const done = computed(() => {
  const gw = next.value?.id ?? 0
  return { moves: moves.value.filter(m => m.gw === gw).sort((a, b) => a.at - b.at), choice: choiceFor(gw) }
})
export const points = computed(() => fpl.value.league && next.value && model(fpl.value.league, next.value.id))
const data = computed(() => { const { team, league } = fpl.value; return team && team.season === league?.season && team.data.number === myNumber.value ? team.data : undefined })
export const team = data
export const squad = computed(() => {
  const l = fpl.value.league, gw = next.value?.id, r = mine.value
  return l && gw && data.value ? squadOf(l, data.value, gw, moves.value, choiceFor(gw), r?.freeGw === gw ? r.free : undefined) : undefined
})
export const advice = computed(() => squad.value && advise(fpl.value.league!, points.value!, squad.value, data.value!))
/** How the same advice did before. It takes a moment, so ask for it only where it is shown. */
export const record = computed(() => fpl.value.league && trackRecord(fpl.value.league))

const here = () => ({ season: fpl.value.league!.season, gw: next.value!.id })
const idOf = (what: string, ...rest: number[]) => ['fpl', what, here().season, here().gw, ...rest].join(':')
function write(rec: Partial<Rec> & { id: string }) {
  const undo = undoPoint([rec.id])
  put({ ...here(), ...rec })
  return undo
}
/** Each returns undo. */
export const addMove = (out: number, into: number) =>
  write({ id: idOf('move', out), type: 'fplMove', out, in: into, sold: squad.value!.sell[out] ?? 0, paid: fpl.value.league!.players[into]!.price, at: Date.now() })
export const removeMove = (out: number) => write({ id: idOf('move', out), deleted: true })
const choose = (c: Choice) => write({ id: idOf('choice'), type: 'fplChoice', ...c })
export const setCaptain = (captain: number | undefined) => choose({ captain })
export const setChip = (chip: ChipName | undefined) => choose({ chip })
/** From the bench into the eleven, or back again. */
export function swapPlayers(up: number, down: number) {
  const swaps = choiceFor(here().gw).swaps ?? [], left = swaps.filter(([a, b]) => a !== up || b !== down)
  return choose({ swaps: left.length < swaps.length ? left : [...swaps, [up, down]] })
}
export const setFree = (free: number) => put({ id: TEAM, free: Math.min(fpl.value.league!.freeMax, Math.max(0, free)) + done.value.moves.length, freeGw: here().gw })

interface Kept { gw: number; moves: [number, number][]; captain?: { id: number; was: number }; chip?: ChipName }
/** Remembers the last advice before a deadline, to look at afterwards. */
export function keepAdvice() {
  if (!advice.value) return
  const all: Advice[] = [...advice.value.worth, ...advice.value.close, ...advice.value.fine], id = idOf('advice'), was = records.value[id] as unknown as (Kept & Rec) | undefined
  const { moves: made, choice } = done.value, captain = all.find(a => a.kind === 'captain'), chip = all.find(a => a.kind === 'chip')
  const kept: Omit<Kept, 'gw'> = {
    // What was advised and then done is not advised any more, but it was our advice.
    moves: [...(was?.moves ?? []).filter(([a, b]) => made.some(m => m.out === a && m.in === b)), ...all.flatMap((a): [number, number][] => a.kind === 'move' ? [[a.out, a.in]] : [])],
    captain: was?.captain && choice.captain === was.captain.id ? was.captain : captain && { id: captain.id, was: captain.was },
    chip: chip?.chip ?? (choice.chip && was?.chip === choice.chip ? was.chip : undefined),
  }
  if (was && JSON.stringify([was.moves, was.captain, was.chip]) === JSON.stringify([kept.moves, kept.captain, kept.chip])) return
  put({ id, type: 'fplAdvice', ...here(), ...kept })
}
export interface Decision { gw: number; moves: { out: number; in: number; did: boolean; points: number }[]; captain?: { id: number; was: number; did: boolean; points: number } }
/** Our advice for past gameweeks, what was done, and the points it brought or would have brought. Newest first. */
export const decisions = computed((): Decision[] => {
  const l = fpl.value.league
  if (!l) return []
  return ofType<Kept>('fplAdvice').filter(a => l.weeks[a.gw]).sort((a, b) => b.gw - a.gw).map(({ gw, moves: m, captain: c }) => {
    const got = (id: number) => l.weeks[gw]![id]?.points ?? 0
    return {
      gw, moves: m.map(([out, into]) => ({ out, in: into, did: moves.value.some(x => x.gw === gw && x.out === out && x.in === into), points: got(into) - got(out) })),
      captain: c && { ...c, did: c.id === c.was || choiceFor(gw).captain === c.id, points: got(c.id) - got(c.was) },
    }
  })
})
