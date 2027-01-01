// What to change before the next deadline, in order of worth, with reasons that can be read.
import { backOn, type ChipName, type League, type Pos } from './fplData'
import { model, type Model } from './fplPoints'
import { chipsLeft, type Squad, type TeamData } from './fplTeam'

/** A reason, without words: the texts turn it into a sentence. */
export type Reason =
  | { why: 'injured' | 'suspended' | 'gone'; id: number; chance: number }
  | { why: 'noMatch' | 'twoMatches' | 'pens' | 'fixtures' | 'soon'; id: number }
  | { why: 'starts' | 'bench'; id: number; starts: number; weeks: number }
  | { why: 'points'; id: number; points: number; other: number; less: number }
  | { why: 'cheaper' | 'dearer'; id: number; by: number }
  | { why: 'popular'; id: number; owned: number }
  | { why: 'back'; id: number; on?: number }
  | { why: 'hit' | 'luck' }
export type Advice =
  | { kind: 'move'; out: number; in: number; /** Points the team gains in the next gameweek, and in five. */ now: number; later: number; /** Between the two players, in the next gameweek. */ gap: number; reasons: Reason[]; against: Reason[]; others: number[]; bank: number; /** Costs four points. */ paid: boolean }
  | { kind: 'chip'; chip: ChipName; points: number; other?: { chip: ChipName; points: number } }
  | { kind: 'captain'; id: number; was: number; next?: number; gain: number }
  | { kind: 'swap'; in: number; out: number; gain: number }
export interface Advised { worth: Advice[]; close: Advice[]; fine: Advice[] }

/** Gameweeks a transfer is judged by. */
export const AHEAD = 5
/** Points a transfer must add in that time; one that costs four points must add more. */
const WORTH = 2, WORTH_PAID = 8
/** Below this, two players are as good as level. */
export const CLOSE = .8
/** How often someone on the bench comes on. A goalkeeper almost never does. */
const BENCH = .1, KEEPER = .02
const sum = (a: number[]) => a.reduce((x, y) => x + y, 0)
const MIN = [0, 1, 3, 2, 1], MAX = [0, 1, 5, 5, 3]

export function bestEleven(ids: number[], pos: (id: number) => Pos, x: (id: number) => number): number[] {
  const sorted = [...ids].sort((a, b) => x(b) - x(a)), count = [0, 0, 0, 0, 0]
  const must = sorted.filter(id => count[pos(id)]! < MIN[pos(id)]! && ++count[pos(id)]!)
  const more = sorted.filter(id => !must.includes(id) && count[pos(id)]! < MAX[pos(id)]! && sum(count) < 11 && ++count[pos(id)]!)
  return [...must, ...more]
}
const legal = (eleven: number[], pos: (id: number) => Pos) => [1, 2, 3, 4].every(p => { const n = eleven.filter(id => pos(id) === p).length; return n >= MIN[p]! && n <= MAX[p]! })

/** Points expected from a team as it stands. */
export function expected(m: Model, s: Squad): number {
  const x = (id: number) => m.of(id, s.gw).total
  return sum(s.order.slice(0, 11).map(x)) + x(s.captain) * (s.chip === '3xc' ? 2 : 1) + (s.chip === 'bboost' ? sum(s.order.slice(11).map(x)) : 0) - s.cost
}

type MoveAdvice = Extract<Advice, { kind: 'move' }>
function tools(l: League, m: Model, s: Squad) {
  const pos = (id: number) => l.players[id]!.pos, x = (id: number) => m.of(id, s.gw).total
  const weeks = Array.from({ length: AHEAD }, (_, i) => s.gw + i).filter(g => l.gameweeks.some(w => w.id === g))
  const points = new Map<number, number[]>(), xs = (id: number) => { let v = points.get(id); if (!v) points.set(id, v = weeks.map(g => m.of(id, g).total)); return v }
  const later = (id: number) => sum(xs(id))
  /** The best eleven and captain in each gameweek, and a little for the bench. */
  const each = (ids: number[]) => weeks.map((_, k) => {
    const at = (id: number) => xs(id)[k]!, eleven = bestEleven(ids, pos, at)
    return sum(eleven.map(at)) + Math.max(...eleven.map(at)) + sum(ids.filter(id => !eleven.includes(id)).map(id => at(id) * (pos(id) === 1 ? KEEPER : BENCH)))
  })
  const outlook = new Map(Object.keys(l.clubs).map(Number).map(c => [c, weeks.flatMap(g => m.fixture(c, g))]))
  const rank = (club: number, f: (c: number) => number) => [...outlook.keys()].sort((a, b) => f(b) - f(a)).indexOf(club)
  const easy = (id: number) => rank(l.players[id]!.club, pos(id) <= 2 ? c => -sum(outlook.get(c)!.map(f => f.conceded)) : c => sum(outlook.get(c)!.map(f => f.scored))) < 5
  function explain(out: number, into: number, paid: boolean): Pick<MoveAdvice, 'reasons' | 'against'> {
    const a = l.players[out]!, b = l.players[into]!, ra = m.recent(out), rb = m.recent(into), reasons: Reason[] = [], against: Reason[] = [], by = s.sell[out]! - b.price
    if (a.chance < 1) reasons.push({ why: a.status === 's' ? 'suspended' : a.status === 'u' ? 'gone' : 'injured', id: out, chance: a.chance })
    if (!m.fixture(a.club, s.gw).length) reasons.push({ why: 'noMatch', id: out })
    if (a.chance === 1 && ra.starts < ra.weeks - 1) reasons.push({ why: 'bench', id: out, starts: ra.starts, weeks: ra.weeks })
    if (!reasons.length) reasons.push({ why: 'points', id: into, points: later(into), other: out, less: later(out) })
    if (m.fixture(b.club, s.gw).length > 1) reasons.push({ why: 'twoMatches', id: into })
    reasons.push({ why: 'starts', id: into, starts: rb.starts, weeks: rb.weeks })
    if (b.pens) reasons.push({ why: 'pens', id: into })
    if (easy(into)) reasons.push({ why: 'fixtures', id: into })
    if (by >= 3) reasons.push({ why: 'cheaper', id: into, by })
    if (paid) against.push({ why: 'hit' })
    const back = backOn(l, a)
    if (a.chance < 1 && a.status !== 'u' && (back !== undefined || a.chance > 0)) against.push({ why: 'back', id: out, on: back })
    if (x(into) - x(out) < CLOSE) against.push({ why: 'soon', id: into })
    if (by <= -3) against.push({ why: 'dearer', id: into, by: -by })
    if (a.owned >= 30 && a.chance > 0) against.push({ why: 'popular', id: out, owned: a.owned })
    if (!against.length) against.push({ why: 'luck' })
    return { reasons, against }
  }
  /** One transfer, from a team with this much in the bank. */
  function move(ids: number[], bank: number, out: number, into: number, paid: boolean): MoveAdvice {
    const was = each(ids), is = each(change(ids, out, into))
    return { kind: 'move', out, in: into, now: is[0]! - was[0]!, later: sum(is) - sum(was), gap: x(into) - x(out), ...explain(out, into, paid), others: [], bank: bank + s.sell[out]! - l.players[into]!.price, paid }
  }
  return { pos, x, later, each, move }
}
const change = (ids: number[], out: number, into: number) => ids.map(id => id === out ? into : id)
/** The same for a transfer the person looks at. */
export const moveFor = (l: League, m: Model, s: Squad, out: number, into: number) => tools(l, m, s).move(s.order.filter(id => l.players[id]), s.bank, out, into, s.free < 1)

export function advise(l: League, m: Model, s: Squad, d: TeamData): Advised {
  const { pos, x, later, each, move } = tools(l, m, s), value = (ids: number[]) => sum(each(ids))
  const order = s.order.filter(id => l.players[id]), base = value(order)

  // Only players who start, and are likely to be able to.
  const sound = Object.values(l.players).filter(p => { const r = m.recent(p.id); return p.chance >= .75 && r.weeks > 0 && r.starts / r.weeks >= .6 && !order.includes(p.id) })
  const better = (out: number, money: number) => sound.filter(p => p.pos === pos(out) && p.price <= money && later(p.id) > later(out) + 1).sort((a, b) => later(b.id) - later(a.id))
  const clubs = (ids: number[]) => { const n: Record<number, number> = {}; for (const id of ids) n[l.players[id]!.club] = (n[l.players[id]!.club] ?? 0) + 1; return n }
  const allowed = (ids: number[], before: number[]) => { const a = clubs(ids), b = clubs(before); return Object.entries(a).every(([c, n]) => n <= 3 || n <= (b[Number(c)] ?? 0)) }

  interface Plan { moves: [number, number][]; gain: number }
  let one: Plan = { moves: [], gain: 0 }, two: Plan = one
  for (const out of order) for (const p of better(out, s.sell[out]! + s.bank)) {
    const ids = change(order, out, p.id)
    if (!allowed(ids, order)) continue
    const gain = value(ids) - base
    if (gain > one.gain) one = { moves: [[out, p.id]], gain }
  }
  const most = Math.max(...order.map(id => s.sell[id]!))
  const some = new Map(order.map(out => {
    const all = better(out, s.sell[out]! + s.bank + most)
    // The best, and the best among those that leave money for the other one.
    return [out, [...new Set([...all.slice(0, 8), ...all.filter(p => p.price <= s.sell[out]! + s.bank).slice(0, 6), ...all.filter(p => p.price <= s.sell[out]! - 5).slice(0, 4)])]]
  }))
  order.forEach((a, i) => order.slice(i + 1).forEach(b => {
    for (const p of some.get(a)!) for (const q of some.get(b)!) {
      if (p === q || p.price + q.price > s.sell[a]! + s.sell[b]! + s.bank) continue
      const rough = later(p.id) + later(q.id) - later(a) - later(b)
      // A captain counts twice, so the gain can't be more than double.
      if (rough * 2 < two.gain) continue
      const ids = change(change(order, a, p.id), b, q.id)
      if (!allowed(ids, order)) continue
      const gain = value(ids) - base
      if (gain > two.gain) two = { moves: [[a, p.id], [b, q.id]], gain }
    }
  }))
  const needs = (n: number) => s.free >= n ? WORTH : WORTH_PAID
  const best = two.gain - one.gain >= needs(2) && two.gain >= needs(1) + needs(2) ? two : one.gain >= needs(1) ? one : { moves: [] as [number, number][] }

  let bank = s.bank, ids = order
  const moves = [...best.moves].sort(([a, p], [b, q]) => (s.sell[b]! - l.players[q]!.price) - (s.sell[a]! - l.players[p]!.price)).map(([out, into], n): Advice => {
    const money = s.sell[out]! + bank, before = ids, planned = best.moves.map(([, p]) => p)
    const others = better(out, money).filter(p => !planned.includes(p.id) && allowed(change(before, out, p.id), before)).slice(0, 2).map(p => p.id)
    const made = move(before, bank, out, into, n >= s.free)
    bank = made.bank
    ids = change(ids, out, into)
    return { ...made, others }
  })
  const out: Advised = { worth: [...moves], close: [], fine: [] }

  if (!s.chip) {
    const ending = chipsLeft(l, d, s.gw).filter(c => c.to === s.gw).map(c => c.name), eleven = ids.slice(0, 11)
    const worth = ([['bboost', sum(ids.slice(11).map(x))], ['3xc', Math.max(...eleven.map(x))]] as [ChipName, number][]).filter(([c]) => ending.includes(c)).sort((a, b) => b[1] - a[1])
    const [first, second] = worth
    if (first) out.worth.push({ kind: 'chip', chip: first[0], points: first[1], other: second && { chip: second[0], points: second[1] } })
  }

  // The captain and the line-up, as they are once the transfers above are made. Only players who are here already.
  const here = ids.slice(0, 11).filter(id => order.includes(id)), ranked = [...here].sort((a, b) => x(b) - x(a)), top = ranked[0]
  if (top) {
    const gain = x(top) - (l.players[s.captain] ? x(s.captain) : 0), keep = here.includes(s.captain) && gain < CLOSE, id = keep ? s.captain : top
    const next = ranked.find(i => i !== id), level = next !== undefined && x(id) - x(next) < CLOSE
    out[!keep ? 'worth' : level ? 'close' : 'fine'].push({ kind: 'captain', id, was: s.captain, next, gain: keep ? x(id) - (next ? x(next) : 0) : gain })
  }
  // With a Bench Boost, everyone scores.
  if (s.chip !== 'bboost') {
    const eleven = ids.slice(0, 11), bench = ids.slice(11)
    for (;;) {
      let top: { in: number; out: number; gain: number } | undefined
      for (const up of bench) for (const down of eleven) {
        const gain = x(up) - x(down)
        if (order.includes(up) && order.includes(down) && gain > (top?.gain ?? .3) && legal(change(eleven, down, up), pos)) top = { in: up, out: down, gain }
      }
      if (!top) break
      eleven[eleven.indexOf(top.out)] = top.in
      bench[bench.indexOf(top.in)] = top.out
      out[top.gain >= CLOSE ? 'worth' : 'close'].push({ kind: 'swap', ...top })
    }
  }
  return out
}

/** Where the gap between two players falls: under 0.8 points, under 1.5, under 2.5, or more. */
const STEPS = [CLOSE, 1.5, 2.5, Infinity]
const step = (gap: number) => STEPS.findIndex(s => gap < s)
/** Measured on gameweeks 7 to 18 of 2026/27. Used until a season has enough of its own. */
const TESTED = [.55, .63, .7, .79]
/** How often the player with more points expected got more, when they did not finish level. */
export const rightShare = (gap: number, r?: Pick<TrackRecord, 'right'>) => (r?.right ?? TESTED)[step(Math.max(0, gap))]!

export interface TrackRecord {
  from: number; to: number
  /** Points for each player in a gameweek: our best 30, the 30 in best form, and everyone who starts regularly. */
  best: number; form: number; regular: number
  right: number[]
  captains: { gw: number; id: number; points: number }[]
  /** The player most teams have, as captain every week. */
  favourite: { id: number; points: number }
}
/** Gives the same advice for past gameweeks, with only what was known then. */
export function trackRecord(l: League): TrackRecord | undefined {
  const all = Object.keys(l.weeks).map(Number).sort((a, b) => a - b), weeks = all.filter(g => g >= 7)
  if (weeks.length < 3) return
  const best: number[] = [], form: number[] = [], regular: number[] = [], wins = STEPS.map(() => 0), of = STEPS.map(() => 0), captains: TrackRecord['captains'] = []
  const mean = (a: number[]) => sum(a) / (a.length || 1)
  const favourite = Object.values(l.players).reduce((a, b) => b.owned > a.owned ? b : a).id
  for (const gw of weeks) {
    const m = model(l, gw, true), got = (id: number, g = gw) => l.weeks[g]?.[id]?.points ?? 0
    const pool = Object.keys(l.players).map(Number).filter(id => m.recent(id).starts >= 3 && m.fixture(l.players[id]!.club, gw).length)
    if (!pool.length) continue
    const x = new Map(pool.map(id => [id, m.of(id, gw).total])), lately = new Map(pool.map(id => [id, sum([1, 2, 3, 4].map(n => got(id, gw - n)))]))
    const top = (v: Map<number, number>) => [...pool].sort((a, b) => v.get(b)! - v.get(a)!).slice(0, 30)
    const ours = top(x)
    best.push(mean(ours.map(id => got(id)))); form.push(mean(top(lately).map(id => got(id)))); regular.push(mean(pool.map(id => got(id))))
    captains.push({ gw, id: ours[0]!, points: got(ours[0]!) })
    for (const a of pool) for (const b of pool) {
      const gap = x.get(a)! - x.get(b)!
      if (gap <= 0 || got(a) === got(b)) continue
      of[step(gap)]!++
      if (got(a) > got(b)) wins[step(gap)]!++
    }
  }
  return {
    from: weeks[0]!, to: weeks.at(-1)!, best: mean(best), form: mean(form), regular: mean(regular), captains,
    right: wins.map((w, i) => of[i]! > 200 ? w / of[i]! : TESTED[i]!), favourite: { id: favourite, points: mean(weeks.map(g => l.weeks[g]![favourite]?.points ?? 0)) },
  }
}
