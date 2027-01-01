import { expect, test } from 'vitest'
import { cutTeam, pickWeek, squadOf, type Move } from '../src/lib/fplTeam'
import { league, sample, type Options, type Sample } from './fplSample'

const team = (s: Sample) => cutTeam(1234, s.history, s.transfers, s.picks(19), pickWeek(s.history)!)
function squad(o: Options = {}, moves: Move[] = [], choice = {}, free?: number) {
  const s = sample(o)
  return squadOf(league(o), team(s), 20, moves, choice, free)
}
const bought = (id: number, paid: number, event = 10) => ({ element_in: id, element_in_cost: paid, element_out: 99, element_out_cost: 50, event, time: '2026-10-01T10:00:00Z' })
const move = (out: number, into: number, sold: number, paid: number, at = 1): Move => ({ gw: 20, out, in: into, sold, paid, at })

test('the squad is the one from the last deadline, in order', () => {
  const s = squad()
  expect(s.order).toEqual([1, 3, 18, 33, 8, 23, 38, 69, 58, 73, 74, 17, 34, 48, 53])
  expect([s.captain, s.vice, s.bank]).toEqual([73, 74, 20])
})
test('selling pays the buying price and half of the rise, rounded down; a fall is paid in full', () => {
  // ARS-8 costs 57, BOU-3 costs 49 and CHE-13 costs 68 now.
  const s = squad({ change: x => { x.transfers = [bought(8, 50), bought(8, 52, 15), bought(18, 55)]; x.bootstrap.elements[57]!.cost_change_start = 3 } })
  expect([s.sell[8], s.sell[18], s.sell[58]]).toEqual([54, 49, 66])
})
test('after a Free Hit, the team, the bank and the prices are those from before it', () => {
  const o: Options = { change: x => {
    x.history.chips = [{ name: 'freehit', event: 19, time: '' }]
    x.history.current[17]!.bank = 7
    x.transfers = [bought(8, 1, 19)]
  } }
  const s = sample(o)
  expect(pickWeek(s.history)).toBe(18)
  expect([squad(o).bank, squad(o).sell[8]]).toEqual([7, 57])
})
test('a team that has never met a deadline has nothing to show', () => {
  expect(pickWeek({ current: [], chips: [] })).toBeUndefined()
})
test('free transfers: one more each week, five at most, kept through a Wildcard', () => {
  const free = (transfers: number[], chips: [string, number][] = [], from = 1) => squad({ change: s => {
    s.history.current = transfers.map((event_transfers, i) => ({ event: 20 - transfers.length + i, event_transfers, points: 1, bank: 0, value: 1000, event_transfers_cost: 0 }))
    s.history.chips = chips.map(([name, event]) => ({ name, event, time: '' }))
    s.entry.started_event = from
  } }).free
  expect(free([0])).toBe(1)
  expect(free([0, 1])).toBe(1)
  expect(free([0, 0, 0])).toBe(3)
  expect(free([0, 0, 0, 0, 0, 0, 0, 0])).toBe(5)
  expect(free([0, 0, 3])).toBe(1)
  expect(free([0, 0, 0, 9], [['wildcard', 19]])).toBe(3)
  expect(free([0, 0, 0, 0], [['freehit', 19]])).toBe(3)
})
test('a transfer made since then takes the other\'s place, money and a free transfer', () => {
  const s = squad({}, [move(73, 118, 70, 76)])
  expect(s.order[9]).toBe(118)
  expect([s.captain, s.bank, s.free, s.cost, s.sell[118]]).toEqual([118, 14, 0, 0, 76])
  expect(squad({}, [move(73, 118, 70, 76), move(8, 98, 57, 67, 2)]).cost).toBe(4)
})
test('transfers of another gameweek, or of someone who is not there, are ignored', () => {
  expect(squad({}, [{ ...move(73, 118, 70, 76), gw: 19 }, move(99, 100, 1, 1)]).order).toEqual(squad().order)
})
test('a player sold again in the same week is followed', () => {
  expect(squad({}, [move(118, 103, 76, 70, 2), move(73, 118, 70, 76, 1)]).order[9]).toBe(103)
})
test('choices change the captain, the line-up and the number of free transfers', () => {
  const s = squad({}, [], { captain: 58, swaps: [[53, 8]], chip: 'bboost' }, 4)
  expect([s.captain, s.order[4], s.order[14], s.chip, s.free]).toEqual([58, 53, 8, 'bboost', 4])
})
