// A made-up league in the shape of FPL's answers: 8 clubs of 15 players. Also served to the browser tests.
// A player's number is (club - 1) * 15 + place: 1-2 goalkeepers, 3-7 defenders, 8-12 midfielders, 13-15 forwards.
// The second goalkeeper and the last of each other kind don't start. Higher clubs are better.
import { cutFixtures, cutPlayers, cutWeek, type League } from '../src/lib/fplData.ts'

const DAY = 864e5
export const CODES = ['ARS', 'BOU', 'BRE', 'CHE', 'LIV', 'MCI', 'MUN', 'TOT']
const NAMES = ['Arsenal', 'Bournemouth', 'Brentford', 'Chelsea', 'Liverpool', 'Man City', 'Man Utd', 'Spurs']
const posOf = (n: number) => n <= 2 ? 1 : n <= 7 ? 2 : n <= 12 ? 3 : 4
const clubOf = (id: number) => Math.ceil(id / 15), placeOf = (id: number) => (id - 1) % 15 + 1
const starts = (id: number) => ![2, 7, 12, 15].includes(placeOf(id))
/** The gameweek's deadline: gameweek 20 is on 5 January 2027, the others a week apart. */
export const deadline = (gw: number) => new Date(Date.UTC(2027, 0, 5, 18) + (gw - 20) * 7 * DAY)

function fixtures() {
  const out: any[] = []
  for (let gw = 1; gw <= 38; gw++) {
    const r = (gw - 1) % 7, ring = [1, 2, 3, 4, 5, 6, 7].map((_, i) => (i + r) % 7 + 1)
    const pairs = [[8, ring[0]!], [ring[1]!, ring[6]!], [ring[2]!, ring[5]!], [ring[3]!, ring[4]!]]
    pairs.forEach(([a, b], n) => {
      const swap = (gw + n) % 2
      out.push({ id: (gw - 1) * 4 + n + 1, event: gw, team_h: swap ? b : a, team_a: swap ? a : b, kickoff_time: new Date(deadline(gw).getTime() + 1.5 * 36e5).toISOString(), finished: false })
    })
  }
  return out
}
export interface Options { next?: number; change?: (s: Sample) => void }
export type Sample = ReturnType<typeof build>
function build(next: number) {
  const all = fixtures()
  const elements = Array.from({ length: 120 }, (_, i) => {
    const id = i + 1, pos = posOf(placeOf(id))
    return {
      id, web_name: `${CODES[clubOf(id) - 1]}-${placeOf(id)}`, team: clubOf(id), element_type: pos, now_cost: [0, 45, 45, 55, 60][pos]! + clubOf(id) * 2,
      cost_change_start: 0, status: 'a', chance_of_playing_next_round: null as number | null, news: '', selected_by_percent: '12.5', penalties_order: placeOf(id) === 13 ? 1 : null,
      goals_scored: 3, assists: 2, total_points: 60,
    }
  })
  const events = Array.from({ length: 38 }, (_, i) => ({
    id: i + 1, deadline_time: deadline(i + 1).toISOString(), finished: i + 1 < next, data_checked: i + 1 < next, is_next: i + 1 === next, is_current: i + 1 === next - 1,
  }))
  const chips = ['wildcard', 'freehit', 'bboost', '3xc'].flatMap(name => [{ name, start_event: 1, stop_event: 19 }, { name, start_event: 20, stop_event: 38 }])
  const live = (gw: number) => ({ elements: elements.map(({ id, team }) => {
    const pos = posOf(placeOf(id)), on = starts(id), q = (.7 + team * .07) * (1 + placeOf(id) % 3 * .1)
    const played = all.filter(f => f.event === gw && (f.team_h === team || f.team_a === team))
    const n = on ? played.length : 0
    return { id, stats: {
      minutes: 90 * n, starts: n, total_points: n * (2 + pos + (id + gw) % 4), bonus: n && (id + gw) % 5 === 0 ? 1 : 0, saves: pos === 1 ? 3 * n : 0, yellow_cards: 0,
      expected_goals: (n * [0, 0, .04, .12, .28][pos]! * q).toFixed(2), expected_assists: (n * [0, .01, .06, .16, .1][pos]! * q).toFixed(2),
    }, explain: played.map(f => ({ fixture: f.id, stats: on ? [{ identifier: 'minutes', points: 2, value: 90 }, ...pos === 2 && gw % 3 === 0 ? [{ identifier: 'defensive_contribution', points: 2, value: 11 }] : []] : [] })) }
  }) })
  // Clubs 1 to 5, three from each. The goalkeeper on the bench never plays.
  const ids = [1, 3, 18, 33, 8, 23, 38, 69, 58, 73, 74, 17, 34, 48, 53]
  return {
    bootstrap: { elements, events, chips, teams: CODES.map((short_name, i) => ({ id: i + 1, short_name, name: NAMES[i]! })), game_settings: { max_extra_free_transfers: 4 }, game_config: { scoring: { assists: 3, goals_scored: { GKP: 10, DEF: 6, MID: 5, FWD: 4 }, clean_sheets: { GKP: 4, DEF: 4, MID: 1, FWD: 0 } } } },
    fixtures: all, live,
    entry: { id: 1234, name: 'Test team', started_event: 1, current_event: next - 1 },
    history: {
      current: Array.from({ length: next - 1 }, (_, i) => ({ event: i + 1, points: 50, bank: 20, value: 1000, event_transfers: 1, event_transfers_cost: 0 })),
      chips: [] as { name: string; event: number; time: string }[],
    },
    transfers: [] as { element_in: number; element_in_cost: number; element_out: number; element_out_cost: number; event: number; time: string }[],
    picks: (_gw: number) => ({ active_chip: null as string | null, picks: ids.map((element, i) => ({ element, position: i + 1, is_captain: element === 73, is_vice_captain: element === 74 })) }),
  }
}
export function sample({ next = 20, change }: Options = {}): Sample {
  const s = build(next)
  change?.(s)
  return s
}
/** What FPL answers at an address after /api/. Undefined is "not found". */
export function answer(s: Sample, path: string): unknown {
  const [a, b, c, d] = path.replace(/^\/?api\//, '').split('/')
  if (a === 'bootstrap-static') return s.bootstrap
  if (a === 'fixtures') return s.fixtures
  if (a === 'event') return s.live(Number(b))
  if (a !== 'entry' || Number(b) !== s.entry.id) return
  return c === 'history' ? s.history : c === 'transfers' ? s.transfers : c === 'event' ? s.picks(Number(d)) : s.entry
}
/** The same, cut down as the app keeps it. */
export function league(o: Options = {}): League {
  const s = sample(o), next = o.next ?? 20
  return { ...cutPlayers(s.bootstrap, 0), fixtures: cutFixtures(s.fixtures), weeks: Object.fromEntries(Array.from({ length: next - 1 }, (_, i) => [i + 1, cutWeek(s.live(i + 1))])) }
}

const THEIRS: [RegExp, string][] = [[/players$/, 'bootstrap-static/'], [/fixtures$/, 'fixtures/'], [/gameweek\/(\d+)$/, 'event/$1/live/'], [/(history|transfers)\/(\d+)$/, 'entry/$2/$1/'], [/picks\/(\d+)\/(\d+)$/, 'entry/$1/event/$2/picks/'], [/team\/(\d+)$/, 'entry/$1/']]
/** Stands in for our own server. `instead` can answer first. */
export const fplServer = (s: () => Sample, instead: (path: string) => Response | undefined = () => undefined) => (path: string): Response => {
  if (path === '/api/sync') return Response.json({ records: [], seq: 0 })
  if (!path.startsWith('/api/fpl/')) return Response.json({ user: { id: 'owner', name: 'Me', role: 'owner' } })
  const ours = path.replace('/api/fpl/', ''), other = instead(ours)
  if (other) return other
  const [r, to] = THEIRS.find(([r]) => r.test(ours))!, out = answer(s(), ours.replace(r, to))
  return out === undefined ? Response.json({}, { status: 404 }) : Response.json(out)
}
