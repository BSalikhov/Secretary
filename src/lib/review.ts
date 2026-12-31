import { t } from './i18n'
import { AREAS, noteText, visible, type Area, type Item } from './items'
import { getState, put } from './store'

/** Answers are saved by these keys. */
export const QUESTIONS = ['proud', 'hard', 'learned', 'people', 'leave'] as const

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
  const x = t.value
  return [
    { title: x.doneIn(year), lines: titles(goalsOf(all, year, 'done')) },
    { title: x.areasTitle, lines: AREAS.filter(a => ratings[a]).map(a => `${x.areas[a]}: ${x.scores[ratings[a]! - 1]}`) },
    ...QUESTIONS.map(k => ({ title: x.questions[k], lines: [answers[k]?.trim() ?? ''].filter(Boolean) })),
    { title: x.letGo, lines: titles(goalsOf(all, year, 'dropped')) },
    { title: x.intentionFor(year + 1), lines: [noteText(`intention:${year + 1}`).trim()].filter(Boolean) },
    { title: x.goalsFor(String(year + 1)), lines: titles(next) },
  ].filter(b => b.lines.length)
}

export const asText = (year: number, blocks: Block[]) =>
  [t.value.inReview(year), ...blocks.map(b => [b.title, ...b.lines.map(l => `- ${l}`)].join('\n'))].join('\n\n')
