// A person's team: what FPL shows of it at the last deadline, and what they told us they changed since.
import type { ChipName, League } from './fplData'

export interface TeamData {
  number: number
  /** Gameweeks played, oldest first. */
  rows: { gw: number; /** Missing in a Free Hit. */ bank?: number; transfers: number }[]
  chips: { name: string; gw: number }[]
  /** Oldest first, without those of a Free Hit, which were taken back. */
  bought: { id: number; paid: number }[]
  /** Eleven who started, then the bench in order. */
  picks: number[]
  captain: number
  vice: number
}
/** A transfer made since the last deadline. */
export interface Move { gw: number; out: number; in: number; sold: number; paid: number; at: number }
/** Decisions for a gameweek. A swap is [from the bench, to the bench]. */
export interface Choice { captain?: number; chip?: ChipName; swaps?: [number, number][] }
export interface Squad {
  gw: number
  order: number[]
  captain: number
  vice: number
  bank: number
  /** What FPL would pay for each player today. */
  sell: Record<number, number>
  free: number
  /** Points paid for transfers beyond the free ones. */
  cost: number
  chip?: ChipName
}

const freeHits = (history: any): number[] => (history.chips as any[]).filter(c => c.name === 'freehit').map(c => c.event)
/** The last gameweek with the real team in it. After a Free Hit, the team goes back to what it was. */
export const pickWeek = (history: any): number | undefined => (history.current as any[]).map(r => r.event).filter(g => !freeHits(history).includes(g)).at(-1)

export function cutTeam(number: number, history: any, transfers: any[], picks: any, until: number): TeamData {
  const hits = freeHits(history), list = [...picks.picks].sort((a: any, b: any) => a.position - b.position)
  return {
    number,
    rows: history.current.map((r: any) => ({ gw: r.event, bank: r.event > until ? undefined : r.bank, transfers: r.event_transfers })),
    chips: history.chips.map((c: any) => ({ name: c.name, gw: c.event })),
    bought: [...transfers].filter(t => !hits.includes(t.event)).sort((a, b) => a.event - b.event || Date.parse(a.time) - Date.parse(b.time)).map(t => ({ id: t.element_in, paid: t.element_in_cost })),
    picks: list.map((p: any) => p.element), captain: list.find((p: any) => p.is_captain)?.element ?? 0, vice: list.find((p: any) => p.is_vice_captain)?.element ?? 0,
  }
}

/** Free transfers at the next deadline. In the first gameweek they are unlimited; a Wildcard and a Free Hit use none and add none. */
export function freeTransfers(d: TeamData, max: number): number {
  let free = 1
  for (const r of d.rows.slice(1))
    if (!d.chips.some(c => c.gw === r.gw && ['wildcard', 'freehit'].includes(c.name))) free = Math.min(max, Math.max(0, free - r.transfers) + 1)
  return free
}

/** Half of a price's rise is paid out, rounded down. */
const sellFor = (price: number, paid: number) => price <= paid ? price : paid + Math.floor((price - paid) / 2)

/** `free` is the number the person typed, if ours was wrong. */
export function squadOf(l: League, d: TeamData, gw: number, moves: Move[], choice: Choice, free = freeTransfers(d, l.freeMax)): Squad {
  const order = [...d.picks], sell: Record<number, number> = {}
  for (const id of order) {
    const p = l.players[id]
    if (p) sell[id] = sellFor(p.price, d.bought.findLast(b => b.id === id)?.paid ?? p.first)
  }
  let { captain, vice } = d, bank = d.rows.findLast(r => r.bank !== undefined)?.bank ?? 0, made = 0
  for (const m of moves.filter(x => x.gw === gw).sort((a, b) => a.at - b.at)) {
    const at = order.indexOf(m.out)
    if (at < 0 || order.includes(m.in) || !l.players[m.in]) continue
    order[at] = m.in
    bank += m.sold - m.paid
    sell[m.in] = sellFor(l.players[m.in]!.price, m.paid)
    if (captain === m.out) captain = m.in
    if (vice === m.out) vice = m.in
    made++
  }
  for (const [up, down] of choice.swaps ?? []) {
    const a = order.indexOf(up), b = order.indexOf(down)
    if (a > 10 && b >= 0 && b < 11) [order[a], order[b]] = [down, up]
  }
  if (choice.captain && order.includes(choice.captain)) {
    if (vice === choice.captain) vice = captain
    captain = choice.captain
  }
  return { gw, order, captain, vice, bank, sell, free: Math.max(0, free - made), cost: 4 * Math.max(0, made - free), chip: choice.chip }
}
/** Which chips can still be played in a gameweek. */
export const chipsLeft = (l: League, d: TeamData, gw: number) =>
  l.chips.filter(c => c.from <= gw && gw <= c.to && !d.chips.some(x => x.name === c.name && x.gw >= c.from && x.gw <= c.to))
