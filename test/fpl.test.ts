// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { signOut } from '../src/lib/account'
import { addMove, advice, decisions, deadlines, fpl, keepAdvice, loadFpl, next, removeMove, resetFpl, setFree, setTeam, squad, swapPlayers, teamNumber } from '../src/lib/fpl'
import { setLanguage } from '../src/lib/i18n'
import { getState, restore } from '../src/lib/store'
import { connect, forget } from '../src/lib/sync'
import { fplServer, sample, type Sample } from './fplSample'
import { fakeCaches } from './ui'

/** The day before gameweek 20's deadline. */
const NOW = Date.UTC(2027, 0, 4, 12)
let s: Sample, asked: string[], broken: (() => Response) | undefined
const reply = fplServer(() => s, path => { asked.push(path); return broken?.() })
beforeEach(async () => {
  vi.stubGlobal('caches', fakeCaches())
  vi.stubGlobal('fetch', async (path: string) => reply(path))
  restore([]); localStorage.clear(); setLanguage('en'); s = sample(); asked = []; broken = undefined
  await resetFpl()
  await connect('key')
})
afterEach(() => { forget(); vi.unstubAllGlobals() })

test('loads the players, each finished gameweek once, and the team', async () => {
  setTeam(1234, 2026)
  await loadFpl(NOW)
  expect(asked.filter(a => a.startsWith('gameweek/'))).toHaveLength(19)
  expect(asked).toEqual(expect.arrayContaining(['players', 'fixtures', 'history/1234', 'transfers/1234', 'picks/1234/19']))
  expect([next.value!.id, squad.value!.order[0], fpl.value.error]).toEqual([20, 1, undefined])
  expect(advice.value!.worth.length + advice.value!.close.length + advice.value!.fine.length).toBeGreaterThan(0)
  asked = []
  await loadFpl(NOW + 60_000)
  expect(asked).toEqual([])
  await loadFpl(NOW + 31 * 60_000)
  expect(asked.filter(a => a.startsWith('gameweek/'))).toEqual([])
  expect(asked).toContain('players')
})
test('a saved copy is shown at once, and stays when FPL is closed', async () => {
  setTeam(1234, 2026)
  await loadFpl(NOW)
  await resetFpl(false)
  let later = NOW + 60 * 60_000
  for (const closed of [() => Response.json({}, { status: 502 }), () => Response.json('The game is being updated.')]) {
    broken = closed
    await loadFpl(later)
    const count = asked.length
    // It is not asked again every minute.
    await loadFpl(later + 60_000)
    expect(asked).toHaveLength(count)
    later += 6 * 60_000
    expect(fpl.value.error).toMatchObject({ key: 'fplClosed' })
    expect([fpl.value.league!.at, squad.value!.order.length]).toEqual([NOW, 15])
  }
})
test('a wrong number is refused, and nothing is saved', async () => {
  await loadFpl(NOW)
  await expect(teamNumber('77', NOW)).rejects.toMatchObject({ key: 'noTeam' })
  await expect(teamNumber('my team', NOW)).rejects.toMatchObject({ key: 'noTeamNumber' })
  expect(Object.values(getState().records).filter(r => !r.deleted)).toEqual([])
})
test('the number is read from a link', async () => {
  await loadFpl(NOW)
  await teamNumber(' https://fantasy.premierleague.com/entry/1234/event/19 ', NOW)
  expect(squad.value!.order[0]).toBe(1)
  await teamNumber('1234', NOW)
  expect(squad.value!.order[0]).toBe(1)
})
test('a new season asks for the new number, and forgets the old weeks and moves', async () => {
  setTeam(1234, 2025)
  await loadFpl(NOW)
  expect(squad.value).toBeUndefined()
  expect(asked.some(a => a.startsWith('history'))).toBe(false)
})
test('a transfer made in FPL changes the team at once, and can be undone', async () => {
  setTeam(1234, 2026)
  await loadFpl(NOW)
  const undo = addMove(73, 118)
  expect([squad.value!.order[9], squad.value!.bank]).toEqual([118, 20 + 70 - 76])
  undo()
  expect(squad.value!.order[9]).toBe(73)
  addMove(73, 118); removeMove(73)
  expect(squad.value!.order[9]).toBe(73)
  swapPlayers(53, 8)
  expect(squad.value!.order[4]).toBe(53)
  swapPlayers(53, 8)
  expect(squad.value!.order[4]).toBe(8)
  setFree(4)
  expect(squad.value!.free).toBe(4)
})
test('undoing the first of two transfers keeps the second', async () => {
  setTeam(1234, 2026)
  await loadFpl(NOW)
  addMove(73, 118); addMove(8, 98)
  removeMove(73)
  expect([squad.value!.order[9], squad.value!.order[4]]).toEqual([73, 98])
})
test('the advice is kept, and compared with what happened', async () => {
  setTeam(1234, 2026)
  await loadFpl(NOW)
  keepAdvice()
  const kept = Object.values(getState().records).find(r => r.type === 'fplAdvice')!
  const before = kept.updatedAt
  keepAdvice()
  expect(Object.values(getState().records).find(r => r.type === 'fplAdvice')!.updatedAt).toBe(before)
  expect(decisions.value).toEqual([])
  s = sample({ next: 21 })
  await loadFpl(NOW + 7 * 864e5)
  const [week] = decisions.value
  expect([week!.gw, week!.captain!.was]).toEqual([20, 73])
  expect(typeof week!.captain!.points).toBe('number')
})
test('the deadlines stay on the device, for reminders', async () => {
  await loadFpl(NOW)
  expect(deadlines.value[0]).toEqual([20, Date.UTC(2027, 0, 5, 18)])
  expect(deadlines.value).toHaveLength(19)
})
test('signing out removes the team', async () => {
  setTeam(1234, 2026)
  await loadFpl(NOW)
  expect(await signOut()).toBe(true)
  expect([fpl.value.team, squad.value]).toEqual([undefined, undefined])
  expect((globalThis.caches as any).size()).toBe(0)
})
test('without an account nothing is asked', async () => {
  forget()
  await loadFpl(NOW)
  expect(asked).toEqual([])
})
