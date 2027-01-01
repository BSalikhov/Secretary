import { points } from '../lib/fpl'
import type { Reason } from '../lib/fplAdvice'
import { next } from '../lib/fpl'
import { player, pointsAt } from './useFpl'

/** What is wrong with a player for the next gameweek, if anything. */
export function problemOf(id: number): Reason | undefined {
  const p = player(id), m = points.value
  if (!p || !m) return
  if (p.chance < 1) return { why: p.status === 's' ? 'suspended' : p.status === 'u' ? 'gone' : 'injured', id, chance: p.chance }
  if (!m.fixture(p.club, next.value!.id).length) return { why: 'noMatch', id }
  const r = m.recent(id)
  return r.starts < r.weeks - 1 ? { why: 'bench', id, starts: r.starts, weeks: r.weeks } : undefined
}
/** The colour of a player's ring. Small doubts and a rest now and then are not marked. */
export function levelOf(id: number): 'bad' | 'good' | 'low' | '' {
  const p = problemOf(id), x = pointsAt(id)
  if (p && (p.why !== 'injured' || p.chance < .75) && x < 3) return 'bad'
  return x >= 4.5 ? 'good' : x < 3 ? 'low' : ''
}
