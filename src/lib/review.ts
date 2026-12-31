import { AREAS, noteText, visible, type Area, type Item } from './items'
import { getState, put } from './store'

export const QUESTIONS: Record<string, string> = {
  proud: 'What are you most grateful for and proud of?',
  hard: 'What was hard, and how did you get through it?',
  learned: 'What did you learn about yourself?',
  people: 'Who helped you, and who needs more of your time?',
  leave: 'Which habit or worry stays behind?',
}
export const SCORES = ['Neglected', 'Weak', 'Fair', 'Good', 'Strong']
export const AREA_KEYS = Object.keys(AREAS) as Area[]

export interface Review { ratings: Partial<Record<Area, number>>; answers: Record<string, string>; finished: boolean }

export function getReview(year: number): Review {
  const r = getState().records[`review:${year}`]
  const live = r && !r.deleted ? r : undefined
  return { ratings: live?.ratings ?? {}, answers: live?.answers ?? {}, finished: !!live?.finished } as Review
}
export const saveReview = (year: number, patch: Partial<Review>) => put({ id: `review:${year}`, type: 'review', ...patch })

export const goalsOf = (all: Item[], year: number, ...states: Item['state'][]) =>
  all.filter(i => i.horizon === 'year' && i.period === String(year) && states.includes(i.state))

export interface Block { title: string; lines: string[] }

export function summarise(year: number, all: Item[], now: Date): Block[] {
  const { ratings, answers } = getReview(year)
  const titles = (l: Item[]) => l.map(i => i.title)
  const next = visible(all, 'year', String(year + 1), now).filter(i => i.state === 'open' || i.state === 'done')
  return [
    { title: `Done in ${year}`, lines: titles(goalsOf(all, year, 'done')) },
    { title: 'Areas of life', lines: AREA_KEYS.filter(a => ratings[a]).map(a => `${AREAS[a]}: ${SCORES[ratings[a]! - 1]}`) },
    ...Object.entries(QUESTIONS).map(([k, title]) => ({ title, lines: [answers[k]?.trim() ?? ''].filter(Boolean) })),
    { title: 'Let go', lines: titles(goalsOf(all, year, 'dropped')) },
    { title: `Intention for ${year + 1}`, lines: [noteText(`intention:${year + 1}`).trim()].filter(Boolean) },
    { title: `Goals for ${year + 1}`, lines: titles(next) },
  ].filter(b => b.lines.length)
}

export const asText = (year: number, blocks: Block[]) =>
  [`${year} in review`, ...blocks.map(b => [b.title, ...b.lines.map(l => `- ${l}`)].join('\n'))].join('\n\n')
