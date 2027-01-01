// What Fantasy Premier League answers, cut down to what is used. Its words for things stay in this file.
export type Pos = 1 | 2 | 3 | 4
/** a: available, d: doubtful, i: injured, s: suspended, u: has left, n: can't play this one. */
export type Status = 'a' | 'd' | 'i' | 's' | 'u' | 'n'
/** Prices are in tenths of a million. */
export interface Player {
  id: number; name: string; club: number; pos: Pos; price: number
  /** The price at the start of the season. */
  first: number
  status: Status
  /** Of playing in the next gameweek, 0 to 1. */
  chance: number
  /** In English, as FPL wrote it. */
  news: string
  /** Percent of teams that have him. */
  owned: number
  pens: boolean; goals: number; assists: number; points: number
}
export interface Gameweek { id: number; deadline: number; done: boolean }
export const CHIPS = ['wildcard', 'freehit', 'bboost', '3xc'] as const
export type ChipName = typeof CHIPS[number]
/** Can be played once in these gameweeks. */
export interface Chip { name: ChipName; from: number; to: number }
export interface Fixture { id: number; gw: number; home: number; away: number }
/** What a player did in a gameweek. */
export interface Played { minutes: number; started: number; points: number; xg: number; xa: number; bonus: number; saves: number; yellow: number; /** Matches with points for defending. */ defence: number }
export type Week = Record<number, Played>
export interface League {
  /** The year it began. */
  season: number
  /** When this copy was made. */
  at: number
  players: Record<number, Player>
  clubs: Record<number, { code: string; name: string }>
  gameweeks: Gameweek[]
  chips: Chip[]
  /** Free transfers that can be saved. */
  freeMax: number
  /** Points by position, from 1. */
  scoring: { goal: number[]; clean: number[]; assist: number }
  fixtures: Fixture[]
  weeks: Record<number, Week>
}

const list = (x: unknown): any[] => {
  // While it updates, FPL can answer with a sentence.
  if (!Array.isArray(x)) throw new Error('Not the expected data')
  return x
}
export function cutPlayers(raw: any, at: number): Omit<League, 'fixtures' | 'weeks'> {
  const events = list(raw?.events), rules = raw.game_config?.scoring ?? {}
  const byPos = (o: any, or: number[]) => [0, ...['GKP', 'DEF', 'MID', 'FWD'].map((k, i) => Number(o?.[k] ?? or[i]))]
  return {
    at, season: new Date(events[0].deadline_time).getUTCFullYear(),
    players: Object.fromEntries(list(raw.elements).map((p): [number, Player] => [p.id, {
      id: p.id, name: p.web_name, club: p.team, pos: p.element_type, price: p.now_cost, first: p.now_cost - p.cost_change_start, status: p.status,
      chance: ['u', 'n'].includes(p.status) ? 0 : (p.chance_of_playing_next_round ?? (p.status === 'a' ? 100 : 0)) / 100,
      news: p.news ?? '', owned: Number(p.selected_by_percent) || 0, pens: p.penalties_order === 1, goals: p.goals_scored, assists: p.assists, points: p.total_points,
    }])),
    clubs: Object.fromEntries(list(raw.teams).map(c => [c.id, { code: c.short_name, name: c.name }])),
    gameweeks: events.map(e => ({ id: e.id, deadline: Date.parse(e.deadline_time), done: !!(e.finished && e.data_checked) })),
    chips: list(raw.chips).filter(c => CHIPS.includes(c.name)).map(c => ({ name: c.name, from: c.start_event, to: c.stop_event })),
    freeMax: 1 + (raw.game_settings?.max_extra_free_transfers ?? 4),
    scoring: { goal: byPos(rules.goals_scored, [10, 6, 5, 4]), clean: byPos(rules.clean_sheets, [4, 4, 1, 0]), assist: rules.assists ?? 3 },
  }
}
/** Matches without a date have no gameweek, and are left out. */
export const cutFixtures = (raw: unknown): Fixture[] => list(raw).filter(f => f.event).map(f => ({ id: f.id, gw: f.event, home: f.team_h, away: f.team_a }))
/** Only those who played. */
export function cutWeek(raw: any): Week {
  const out: Week = {}
  for (const { id, stats: s, explain } of list(raw?.elements)) {
    if (!s.minutes) continue
    const defence = (explain as any[]).filter(f => f.stats.some((x: any) => x.identifier === 'defensive_contribution' && x.points > 0)).length
    out[id] = { minutes: s.minutes, started: s.starts, points: s.total_points, xg: Number(s.expected_goals), xa: Number(s.expected_assists), bonus: s.bonus, saves: s.saves, yellow: s.yellow_cards, defence }
  }
  return out
}

/** The gameweek to plan for. Undefined when the season is over. */
export const nextGameweek = (l: League, now: number) => l.gameweeks.find(g => g.deadline > now)
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
/** The day named in the news: "Expected back 16 Jan", "Suspended until 5 Jan". */
export function backOn(l: Pick<League, 'season'>, p: Player): number | undefined {
  const m = /(?:back|until) (\d{1,2}) ([A-Z][a-z]{2})/.exec(p.news), month = MONTHS.indexOf(m?.[2] ?? '')
  return m && month >= 0 ? Date.UTC(l.season + (month < 6 ? 1 : 0), month, Number(m[1])) : undefined
}
const DAY = 864e5
/** The chance that a player can play in a gameweek, seen from before `next`. */
export function chanceOf(l: League, id: number, gw: number, next: number): number {
  const p = l.players[id]!
  if (p.chance === 1 || p.status === 'u' || p.status === 'n' && gw === next) return p.chance
  const back = backOn(l, p)
  if (back !== undefined) {
    const first = l.gameweeks.find(g => g.id === gw)?.deadline ?? 0
    // Matches are played up to about two days after a deadline.
    return first + 2 * DAY >= back ? 1 : 0
  }
  if (p.status === 'n') return 1
  return p.chance && Math.min(1, p.chance + .25 * (gw - next))
}
