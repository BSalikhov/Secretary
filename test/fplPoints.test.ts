import { expect, test } from 'vitest'
import { chanceOf, cutFixtures, cutPlayers, cutWeek } from '../src/lib/fplData'
import { model } from '../src/lib/fplPoints'
import { league, type Options } from './fplSample'

const change = (id: number, o: object): Options => ({ change: s => { Object.assign(s.bootstrap.elements[id - 1]!, o) } })

test('keeps what is needed, and drops players who left and those who never play', () => {
  const l = league({ change: s => { Object.assign(s.bootstrap.elements[0]!, { status: 'u', news: 'Has joined Getafe on loan' }); s.bootstrap.elements[19]!.cost_change_start = 3 } })
  expect([l.season, l.clubs[1], l.freeMax]).toEqual([2026, { code: 'ARS', name: 'Arsenal' }, 5])
  expect(l.players[20]).toMatchObject({ name: 'BOU-5', club: 2, pos: 2, price: 49, first: 46, chance: 1, owned: 12.5 })
  // Still known by name, as someone may have him.
  expect(l.players[1]).toMatchObject({ chance: 0, status: 'u' })
  expect(Object.keys(l.weeks[18]!).length).toBe(88)
  expect(l.weeks[18]![3]).toEqual(expect.objectContaining({ minutes: 90, started: 1, defence: 1 }))
  expect(l.weeks[17]![3]!.defence).toBe(0)
})
test('an answer that is not data is refused', () => {
  expect(() => cutPlayers('The game is being updated.', 0)).toThrow()
  expect(() => cutFixtures({})).toThrow()
  expect(() => cutWeek(null)).toThrow()
})
test('a doubt counts for the next gameweek and fades; a date in the news says when he is back', () => {
  const l = league(change(3, { status: 'd', chance_of_playing_next_round: 50, news: 'Knee injury - 50% chance of playing' }))
  expect([20, 21, 22].map(g => chanceOf(l, 3, g, 20))).toEqual([.5, .75, 1])
  // Gameweek 20 begins on 5 January, 21 on the 12th.
  const back = league(change(3, { status: 's', chance_of_playing_next_round: 0, news: 'Suspended until 12 Jan' }))
  expect([20, 21].map(g => chanceOf(back, 3, g, 20))).toEqual([0, 1])
  const out = league(change(3, { status: 'i', chance_of_playing_next_round: 0, news: 'Knee injury - Unknown return date' }))
  expect([20, 24].map(g => chanceOf(out, 3, g, 20))).toEqual([0, 0])
})
test('the points are the sum of four reasons, and someone who never plays gets none', () => {
  const m = model(league(), 20), p = m.of(13, 20)
  expect(p.total).toBeCloseTo(p.play + p.goals + p.clean + p.extra)
  expect(p.play).toBeCloseTo(1.9)
  expect(p.goals).toBeGreaterThan(1)
  expect(m.of(15, 20).total).toBe(0)
  expect(m.of(106, 20).clean).toBeGreaterThan(0)
  expect(m.of(13, 20).clean).toBe(0)
})
test('an injured player is worth only his chance of playing', () => {
  const whole = model(league(), 20).of(13, 20).total
  expect(model(league(change(13, { status: 'd', chance_of_playing_next_round: 25, news: '' })), 20).of(13, 20).total).toBeCloseTo(whole / 4)
})
test('no match is no points, and two matches are added', () => {
  const l = league(), f = l.fixtures.find(x => x.gw === 20 && (x.home === 1 || x.away === 1))!, one = model(l, 20).of(13, 20).total
  const none = { ...l, fixtures: l.fixtures.filter(x => x !== f) }
  expect(model(none, 20).of(13, 20).total).toBe(0)
  const two = { ...l, fixtures: [...l.fixtures, { ...f, id: 999 }] }
  expect(model(two, 20).of(13, 20).total).toBeCloseTo(one * 2)
})
test('a week without a match is not a week on the bench', () => {
  const l = league(), f = l.fixtures.find(x => x.gw === 19 && (x.home === 1 || x.away === 1))!
  const weeks = { ...l.weeks, 19: Object.fromEntries(Object.entries(l.weeks[19]!).filter(([id]) => ![f.home, f.away].includes(l.players[Number(id)]!.club))) }
  const blank = { ...l, weeks, fixtures: l.fixtures.filter(x => x !== f) }
  expect(model(blank, 20).recent(13).starts).toBe(5)
  expect(model(blank, 20).of(13, 20).play).toBeCloseTo(1.9)
})
test('a weaker opponent means more goals, and so does playing at home', () => {
  const l = league(), m = model(l, 20), f = { id: 1, gw: 30, at: 0 }
  const against = (home: number, away: number, id: number) => model({ ...l, fixtures: [...l.fixtures.filter(x => x.gw !== 30), { ...f, home, away }] }, 20).of(id, 30).goals
  expect(against(1, 2, 13)).toBeGreaterThan(against(2, 1, 13))
  expect(m.fixture(8, 20)[0]!.scored).toBeGreaterThan(m.fixture(1, 20)[0]!.scored)
})
test('a replay uses nothing from later weeks, nor today\'s injuries', () => {
  const l = league(change(13, { status: 'i', chance_of_playing_next_round: 0, news: '' })), early = { ...l, weeks: Object.fromEntries(Object.entries(l.weeks).filter(([g]) => Number(g) < 10)) }
  const replay = model(l, 10, true).of(13, 10)
  expect(replay.total).toBeGreaterThan(1)
  expect(model(early, 10, true).of(13, 10)).toEqual(replay)
})
