import { expect, test } from 'vitest'
import { advise, bestEleven, expected, rightShare, trackRecord, type Advice } from '../src/lib/fplAdvice'
import { model } from '../src/lib/fplPoints'
import { cutTeam, pickWeek, squadOf, type Choice, type Move } from '../src/lib/fplTeam'
import { league, sample, type Options } from './fplSample'

function scene(o: Options = {}, moves: Move[] = [], choice: Choice = {}, free?: number) {
  const s = sample(o), l = league(o), next = o.next ?? 20, data = cutTeam(1234, s.history, s.transfers, s.picks(next - 1), pickWeek(s.history)!)
  const squad = squadOf(l, data, next, moves, choice, free), m = model(l, next)
  return { l, m, squad, data, ...advise(l, m, squad, data) }
}
const of = <K extends Advice['kind']>(list: Advice[], kind: K) => list.filter((a): a is Extract<Advice, { kind: K }> => a.kind === kind)
const set = (id: number, o: object): Options => ({ change: s => { Object.assign(s.bootstrap.elements[id - 1]!, o) } })
const hurt = { status: 'i', chance_of_playing_next_round: 0, news: 'Knee injury - Unknown return date' }

test('the best eleven is a legal one', () => {
  const pos = (id: number) => (id <= 2 ? 1 : id <= 7 ? 2 : id <= 12 ? 3 : 4) as 1 | 2 | 3 | 4
  const squad = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]
  const count = (x: (id: number) => number) => { const e = bestEleven(squad, pos, x); return [1, 2, 3, 4].map(p => e.filter(id => pos(id) === p).length) }
  expect(count(id => id)).toEqual([1, 3, 4, 3])
  expect(count(id => 20 - id)).toEqual([1, 5, 4, 1])
})
test('an injured player is replaced, with the reason, within the money and the rules', () => {
  const { worth, l, squad } = scene(set(73, hurt)), [move] = of(worth, 'move')
  expect(move!.out).toBe(73)
  const into = l.players[move!.in]!
  expect(into.pos).toBe(4)
  expect(into.price).toBeLessThanOrEqual(squad.sell[73]! + squad.bank)
  expect(move!.reasons[0]).toEqual({ why: 'injured', id: 73, chance: 0 })
  expect(move!.now).toBeGreaterThan(.5)
  expect(move!.later).toBeGreaterThan(move!.now)
  expect(move!.against.length).toBeGreaterThan(0)
  expect(move!.others).not.toContain(move!.in)
})
test('never a fourth player from a club', () => {
  // Three from each of clubs 1 to 5: a replacement comes from the same club, or from 6 to 8.
  const { worth, l } = scene(set(73, hurt), [], {}, 2), ids = of(worth, 'move').map(m => m.in)
  const clubs = [1, 3, 18, 33, 8, 23, 38, 69, 58, 73, 74, 17, 34, 48, 53].filter(id => !of(worth, 'move').some(m => m.out === id)).concat(ids).map(id => l.players[id]!.club)
  expect(Math.max(...[1, 2, 3, 4, 5, 6, 7, 8].map(c => clubs.filter(x => x === c).length))).toBeLessThanOrEqual(3)
})
test('with two free transfers, two can be advised, the one that frees money first', () => {
  const { worth, l, squad } = scene({ change: s => { for (const id of [73, 69, 48, 53]) Object.assign(s.bootstrap.elements[id - 1]!, hurt); s.history.current[18]!.bank = 0 } }, [], {}, 2)
  const moves = of(worth, 'move')
  expect(moves).toHaveLength(2)
  expect([73, 69, 48, 53]).toEqual(expect.arrayContaining(moves.map(m => m.out)))
  let bank = squad.bank
  for (const m of moves) { bank += squad.sell[m.out]! - l.players[m.in]!.price; expect(bank).toBeGreaterThanOrEqual(0); expect(m.bank).toBe(bank) }
})
test('the gain is the team\'s, not the gap between two players: a reserve keeper hardly counts', () => {
  const s = scene(set(73, hurt)), [move] = of(s.worth, 'move'), x = (id: number) => s.m.of(id, 20).total
  // Without the transfer, someone from the bench would have played.
  expect(move!.gap).toBeCloseTo(x(move!.in))
  expect(move!.now).toBeLessThan(move!.gap)
  expect(of(scene().worth, 'move').map(m => m.out)).not.toContain(17)
})
test('a small gain is not worth a transfer, and without a free one even less', () => {
  // Nobody has money to improve, and everyone plays.
  const poor: Options = { change: s => { s.history.current[18]!.bank = 0; for (const e of s.bootstrap.elements) if (e.team > 5) e.now_cost += 40 } }
  expect(of(scene(poor).worth, 'move')).toEqual([])
  const none = scene(set(73, hurt), [], {}, 0), [move] = of(none.worth, 'move')
  if (move) expect(move.later - 4).toBeGreaterThanOrEqual(4)
})
test('someone who might not play, or does not start, is never advised', () => {
  const first = of(scene(set(73, hurt)).worth, 'move')[0]!.in
  const second = of(scene({ change: s => { Object.assign(s.bootstrap.elements[72]!, hurt); Object.assign(s.bootstrap.elements[first - 1]!, { status: 'd', chance_of_playing_next_round: 50, news: '' }) } }).worth, 'move')[0]!.in
  expect(second).not.toBe(first)
  expect([second % 15, first % 15]).not.toContain(0)
})
test('the captain: changed when it clearly helps, a close call when it does not', () => {
  const clear = scene(set(73, { ...hurt, news: 'Knee injury - Expected back 30 Jan' }), [], {}, 0)
  const all = [...clear.worth, ...clear.close], [c] = of(all, 'captain')
  expect(c!.id).not.toBe(73)
  expect(of(clear.worth, 'captain')).toHaveLength(1)
  const { close, fine } = scene()
  expect(of([...close, ...fine], 'captain')).toHaveLength(1)
})
test('a better player on the bench should start', () => {
  const s = scene(set(8, hurt), [], {}, 0), swaps = of([...s.worth, ...s.close], 'swap')
  expect(swaps[0]).toMatchObject({ out: 8 })
  expect([34, 48, 53]).toContain(swaps[0]!.in)
  // Once it is done, it is not advised again.
  const again = scene(set(8, hurt), [], { swaps: [[swaps[0]!.in, 8]] }, 0)
  expect(of([...again.worth, ...again.close], 'swap').filter(x => x.out === 8)).toEqual([])
})
test('a chip that ends at this deadline is advised, the better of the two', () => {
  const last = scene({ next: 19 }), [chip] = of(last.worth, 'chip')
  expect(chip).toMatchObject({ chip: 'bboost', points: expect.any(Number) })
  expect(chip!.points).toBeGreaterThan(chip!.other!.points)
  expect(of(scene({ next: 18 }).worth, 'chip')).toEqual([])
  // Used before, or in this gameweek: nothing to advise.
  const used = scene({ next: 19, change: s => { s.history.chips = ['bboost', '3xc', 'wildcard', 'freehit'].map(name => ({ name, event: 5, time: '' })) } })
  expect(of(used.worth, 'chip')).toEqual([])
  const now = scene({ next: 19 }, [], { chip: 'bboost' })
  expect(of(now.worth, 'chip')).toEqual([])
  expect(of([...now.worth, ...now.close], 'swap')).toEqual([])
})
test('the points expected: eleven, the captain again, and what a chip adds', () => {
  const s = scene(), x = (id: number) => s.m.of(id, 20).total, eleven = s.squad.order.slice(0, 11).reduce((a, id) => a + x(id), 0), bench = s.squad.order.slice(11).reduce((a, id) => a + x(id), 0)
  expect(expected(s.m, s.squad)).toBeCloseTo(eleven + x(73))
  expect(expected(s.m, { ...s.squad, chip: '3xc' })).toBeCloseTo(eleven + 2 * x(73))
  expect(expected(s.m, { ...s.squad, chip: 'bboost' })).toBeCloseTo(eleven + x(73) + bench)
  expect(expected(s.m, { ...s.squad, cost: 4 })).toBeCloseTo(eleven + x(73) - 4)
})
test('the record replays past gameweeks, and a wider gap is right more often', () => {
  const r = trackRecord(league())!
  expect([r.from, r.to]).toEqual([7, 19])
  expect(r.best).toBeGreaterThan(r.regular)
  expect(r.captains).toHaveLength(13)
  expect(r.right.every(x => x > 0 && x <= 1)).toBe(true)
  expect(trackRecord(league({ next: 8 }))).toBeUndefined()
})
test('how sure: from the record, or from last season\'s test when there is none', () => {
  expect([.3, 1, 2, 4].map(g => rightShare(g))).toEqual([.55, .63, .7, .79])
  expect(rightShare(1, { right: [.5, .6, .7, .8] })).toBe(.6)
})
