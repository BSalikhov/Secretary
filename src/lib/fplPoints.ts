// How many points a player can be expected to get, from this season's numbers. Each part can be explained.
import { chanceOf, type League, type Played, type Pos } from './fplData'

export interface Parts { play: number; goals: number; clean: number; extra: number; total: number }
/** One match of a club: who against, and the goals each side can be expected to score. */
export interface Match { against: number; home: boolean; scored: number; conceded: number }
export interface Recent { /** Gameweeks in which his club played, at most five. */ weeks: number; starts: number; points: (number | undefined)[]; minutes: number[] }
export interface Model {
  of(id: number, gw: number): Parts
  /** The club's matches in a gameweek: none, one or two. */
  fixture(club: number, gw: number): Match[]
  recent(id: number): Recent
  /** Expected goals and assists in 90 minutes. */
  threat(id: number): number
}

/** Averages count as much as this many matches, so that one good evening does not decide. */
const PRIOR = 4, CLUB_PRIOR = 5
const HOME = 1.1, AWAY = .9
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
const NONE: Parts = { play: 0, goals: 0, clean: 0, extra: 0, total: 0 }

/** Uses only weeks before `before`. A replay of the past ignores today's injuries. */
export function model(l: League, before: number, replay = false): Model {
  const weeks = Object.keys(l.weeks).map(Number).filter(g => g < before).sort((a, b) => a - b)
  const matches = new Map<string, { against: number; home: boolean; id: number }[]>()
  const add = (club: number, gw: number, m: { against: number; home: boolean; id: number }) => {
    const key = `${club}:${gw}`, had = matches.get(key)
    if (had) had.push(m); else matches.set(key, [m])
  }
  for (const f of l.fixtures) { add(f.home, f.gw, { against: f.away, home: true, id: f.id }); add(f.away, f.gw, { against: f.home, home: false, id: f.id }) }
  const played = (club: number, gw: number) => matches.get(`${club}:${gw}`) ?? []

  // How well each club creates chances and allows them, against the average of 1. Home and away are evened out.
  const xg = new Map<string, number>()
  for (const g of weeks) for (const [id, p] of Object.entries(l.weeks[g]!)) {
    const club = l.players[Number(id)]?.club
    if (club) xg.set(`${club}:${g}`, (xg.get(`${club}:${g}`) ?? 0) + p.xg)
  }
  const made: Record<number, number[]> = {}, allowed: Record<number, number[]> = {}
  for (const c of Object.keys(l.clubs).map(Number)) { made[c] = []; allowed[c] = [] }
  for (const f of l.fixtures) {
    if (!weeks.includes(f.gw)) continue
    const of = (c: number) => (xg.get(`${c}:${f.gw}`) ?? 0) / played(c, f.gw).length
    const h = of(f.home) / HOME, a = of(f.away) / AWAY
    made[f.home]?.push(h); allowed[f.away]?.push(h); made[f.away]?.push(a); allowed[f.home]?.push(a)
  }
  const every = Object.values(made).flat(), mean = every.length ? sum(every) / every.length : 1.4
  const level = (v: number[] = []) => (sum(v) + CLUB_PRIOR * mean) / (v.length + CLUB_PRIOR) / (mean || 1)
  const attack = Object.fromEntries(Object.entries(made).map(([c, v]) => [c, level(v)])), defence = Object.fromEntries(Object.entries(allowed).map(([c, v]) => [c, level(v)]))

  const fixture = (club: number, gw: number): Match[] => played(club, gw).map(({ against, home }) => ({
    against, home, scored: mean * attack[club]! * defence[against]! * (home ? HOME : AWAY), conceded: mean * attack[against]! * defence[club]! * (home ? AWAY : HOME),
  }))

  const KEYS = ['xg', 'xa', 'bonus', 'saves', 'yellow', 'defence'] as const
  type Sums = Record<typeof KEYS[number], number> & { matches: number }
  const total = (rows: Played[]): Sums => ({ ...Object.fromEntries(KEYS.map(k => [k, sum(rows.map(r => r[k]))])) as Record<typeof KEYS[number], number>, matches: sum(rows.map(r => r.minutes)) / 90 })
  const rowsOf = new Map<number, Played[]>(), byPos: Record<number, Played[]> = { 1: [], 2: [], 3: [], 4: [] }
  for (const g of weeks) for (const [key, p] of Object.entries(l.weeks[g]!)) {
    const id = Number(key), pos = l.players[id]?.pos
    if (!pos) continue
    const had = rowsOf.get(id)
    if (had) had.push(p); else rowsOf.set(id, [p])
    byPos[pos]!.push(p)
  }
  const usual = Object.fromEntries(([1, 2, 3, 4] as Pos[]).map(pos => [pos, total(byPos[pos]!)]))

  /** Per 90 minutes, pulled towards what is usual for the position. */
  const rates = new Map<number, Record<typeof KEYS[number], number>>()
  function rate(id: number) {
    const known = rates.get(id)
    if (known) return known
    const own = total(rowsOf.get(id) ?? []), all = usual[l.players[id]!.pos]!
    const out = Object.fromEntries(KEYS.map(k => [k, (own[k] + PRIOR * (all.matches ? all[k] / all.matches : 0)) / (own.matches + PRIOR)])) as Record<typeof KEYS[number], number>
    rates.set(id, out)
    return out
  }
  const lately = new Map<number, number[]>()
  function lastWeeks(club: number): number[] {
    let g = lately.get(club)
    if (!g) lately.set(club, g = weeks.filter(w => played(club, w).length).slice(-5))
    return g
  }
  function recent(id: number): Recent {
    const g = lastWeeks(l.players[id]!.club), rows = g.map(w => l.weeks[w]![id])
    return { weeks: g.length, starts: rows.filter(r => r?.started).length, points: rows.map(r => r?.points), minutes: rows.map(r => r?.minutes ?? 0) }
  }

  const done = new Map<string, Parts>()
  function of(id: number, gw: number): Parts {
    const key = `${id}:${gw}`, known = done.get(key)
    if (known) return known
    const p = l.players[id], out = { ...NONE }
    if (!p) return NONE
    const g = lastWeeks(p.club), rows = g.map(w => l.weeks[w]![id]), games = sum(g.map(w => played(p.club, w).length))
    const starts = games ? Math.min(1, sum(rows.map(r => r?.started ?? 0)) / games) : 0, time = games ? Math.min(1, sum(rows.map(r => r?.minutes ?? 0)) / games / 90) : 0
    if (time) {
      const r = rate(id), { goal, clean, assist } = l.scoring, back = p.pos <= 2
      for (const m of fixture(p.club, gw)) {
        const eased = defence[m.against]! * (m.home ? HOME : AWAY)
        out.play += starts * 1.9
        // A goal has more than the last pass: rebounds and penalties won count as assists too.
        out.goals += time * eased * (r.xg * goal[p.pos]! + r.xa * 1.25 * assist)
        out.clean += starts * (Math.exp(-m.conceded * 1.05) * clean[p.pos]! - (back ? m.conceded * .4 : 0))
        out.extra += time * (r.bonus + (p.pos === 1 ? r.saves / 3 : r.defence * 2) - r.yellow)
      }
      const chance = replay ? 1 : chanceOf(l, id, gw, before)
      out.play *= chance; out.goals *= chance; out.clean *= chance; out.extra *= chance
      out.total = out.play + out.goals + out.clean + out.extra
    }
    done.set(key, out)
    return out
  }
  return { of, fixture, recent, threat: id => rate(id).xg + rate(id).xa }
}
