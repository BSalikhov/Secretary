// @vitest-environment happy-dom
import { render, waitFor, within } from '@testing-library/vue'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { done, loadFpl, resetFpl, setTeam, squad } from '../src/lib/fpl'
import { setLanguage } from '../src/lib/i18n'
import { connect, forget, setAccount } from '../src/lib/sync'
import App from '../src/ui/App.vue'
import { now, startApp, toast } from '../src/ui/state'
import { fplServer, sample, type Sample } from './fplSample'
import { click, fakeCaches, reset, screen, type } from './ui'

startApp()
/** An hour and a quarter before gameweek 20's deadline. */
const NOW = new Date(Date.UTC(2027, 0, 5, 16, 45))
const hurt = { status: 'i', chance_of_playing_next_round: 0, news: 'Knee injury - Unknown return date' }
let s: Sample, closed: boolean
beforeEach(async () => {
  reset(NOW); localStorage.clear(); setLanguage('en'); closed = false
  s = sample({ change: x => { Object.assign(x.bootstrap.elements[72]!, hurt); for (const r of x.history.current.slice(-1)) r.event_transfers = 0 } })
  vi.stubGlobal('caches', fakeCaches())
  vi.stubGlobal('fetch', async (path: string) => fplServer(() => s, () => closed ? Response.json({}, { status: 502 }) : undefined)(path))
  await resetFpl()
  await connect('key')
})
afterEach(async () => { await loadFpl(NOW.getTime()); forget(); setLanguage('en'); vi.unstubAllGlobals() })
const open = (hash = '#/fantasy') => { location.hash = hash; dispatchEvent(new Event('hashchange')); return render(App) }
/** With a team, and everything loaded. */
async function ready(hash?: string) { setTeam(1234, 2026); await loadFpl(NOW.getTime()); return open(hash) }
const sheet = () => within(screen.getByRole('dialog'))

test('the tile invites to add a team, then shows the time left and how much to change', async () => {
  const page = open('')
  expect(screen.getByRole('link', { name: /^Fantasy football/ }).getAttribute('href')).toBe('#/fantasy')
  screen.getByText('What should I change this week?')
  page.unmount()
  await ready('')
  await screen.findByText('1 h 15 min left')
  screen.getByText(/changes? worth making/)
})
test('the first visit asks for the team, and opens this week', async () => {
  open()
  await type('Team number, or the link to your Points page', 'https://fantasy.premierleague.com/entry/1234/event/19')
  await click('Show my team')
  await screen.findByRole('heading', { name: 'Gameweek 20' })
  await screen.findByRole('heading', { name: 'Worth doing' })
})
test('a wrong number is explained', async () => {
  open()
  await type('Team number, or the link to your Points page', '77')
  await click('Show my team')
  await screen.findByText(/FPL has no team with this number/)
})
test.each([['a family member', () => setAccount({ id: 'm', name: 'Mum', role: 'member' })], ['someone who is not signed in', forget]])('only the owner sees it, not %s', async (_, who) => {
  who()
  const page = open('')
  expect(screen.queryByRole('link', { name: /^Fantasy football/ })).toBeNull()
  page.unmount()
  // Nor by its address.
  open('#/fantasy')
  screen.getByRole('link', { name: /^Planner/ })
  expect(screen.queryByText(/Fantasy football/)).toBeNull()
})
test('a transfer: its reasons, then done, then taken back', async () => {
  await ready()
  await click(/^Sell LIV-13, buy/)
  sheet().getByText('LIV-13 is injured.'); sheet().getByText('Side by side')
  await click('I made this transfer')
  expect(done.value.moves.map(m => m.out)).toEqual([73])
  expect(squad.value!.order).not.toContain(73)
  expect(toast.value!.text).toMatch(/^Done\. Your team should now score \d+ points$/)
  const list = (await screen.findByRole('heading', { name: 'Done' })).closest('section')!
  within(list).getByText(/^Sell LIV-13, buy/)
  toast.value!.undo!()
  await waitFor(() => expect(screen.queryByRole('heading', { name: 'Done' })).toBeNull())
  // The circle does the same, both ways.
  await click(/^Done: Sell LIV-13/, 'checkbox')
  expect(done.value.moves).toHaveLength(1)
  await click(/^Done: Sell LIV-13/, 'checkbox')
  expect(done.value.moves).toHaveLength(0)
})
test('another good choice can be made instead', async () => {
  await ready()
  await click(/^Sell LIV-13, buy/)
  const other = sheet().getAllByRole('button', { name: /points expected in 5 gameweeks/ })[0]!, name = other.querySelector('b')!.textContent!
  await click(new RegExp(`^${name}`))
  sheet().getByRole('heading', { name: `Sell LIV-13, buy ${name}` })
})
test('the captain is chosen from the eleven', async () => {
  await ready('#/fantasy/team')
  await click(/^ARS-8,/)
  await click('Make ARS-8 your captain')
  expect(squad.value!.captain).toBe(8)
})
test('my team: fifteen players, what to watch, the money, and a correction of free transfers', async () => {
  await ready('#/fantasy/team')
  await waitFor(() => expect(screen.getAllByRole('button', { name: /points expected/ }).length).toBeGreaterThanOrEqual(15))
  const watch = screen.getByRole('heading', { name: 'To watch' }).closest('section')!
  within(watch).getByText('LIV-13'); within(watch).getByText('LIV-13 is injured.')
  screen.getByText('£2.0m')
  expect(squad.value!.free).toBe(2)
  await click('One more')
  expect(squad.value!.free).toBe(3)
  await click('One fewer'); await click('One fewer')
  expect(squad.value!.free).toBe(1)
})
test('two players are ticked and compared', async () => {
  await ready('#/fantasy/players')
  await click('Compare TOT-13', 'checkbox')
  screen.getByRole('button', { name: 'TOT-13: tick one more' })
  await click('Compare MUN-13', 'checkbox')
  await click('Compare TOT-13 and MUN-13')
  sheet().getByText('Points expected this gameweek'); expect(sheet().getAllByText('£7.6m')).toHaveLength(2)
})
test('players are found by name and position', async () => {
  await ready('#/fantasy/players')
  await type('Player\'s name', 'tot-1')
  await click('GK', 'radio')
  expect(screen.getAllByRole('checkbox', { name: /^Compare/ }).map(c => c.getAttribute('aria-label'))).toEqual(['Compare TOT-1'])
  await type('Player\'s name', 'nobody')
  screen.getByText('No player with this name.')
})
test('fixtures: the best club for attackers first, and another order for defenders', async () => {
  await ready('#/fantasy/fixtures')
  const first = () => screen.getAllByRole('row')[1]!.textContent
  expect(screen.getAllByRole('row')).toHaveLength(9)
  expect(first()).toContain('home')
  await click('For defenders', 'radio')
  screen.getByText(/Clubs that should concede least/)
})
test('a transfer made elsewhere is added by hand', async () => {
  await ready()
  await click('Add a transfer')
  await type('Who did you buy?', 'TOT-14')
  await click(/^TOT-14/)
  expect(sheet().getByRole('button', { name: 'Add transfer' })).toHaveProperty('disabled', true)
  sheet().getByRole('button', { name: /^LIV-14/ }).click()
  await screen.findByText('✓')
  await click('Add transfer')
  expect(done.value.moves).toMatchObject([{ out: 74, in: 119 }])
})
test('the record shows how the advice did', async () => {
  await ready('#/fantasy/record')
  screen.getByText('Our 30 best players'); screen.getByText('Close call')
  expect(screen.getAllByText(/of 10$/)).toHaveLength(4)
})
test('while FPL is closed, the saved team stays, with its time', async () => {
  await ready()
  closed = true
  now.value = new Date(NOW.getTime() + 40 * 60_000)
  await screen.findByText(/FPL can't be reached/)
  screen.getByText(/^Saved copy: /)
  screen.getByRole('heading', { name: 'Worth doing' })
})
test('after the last deadline, the season is over', async () => {
  await ready()
  now.value = new Date(Date.UTC(2027, 5, 30))
  await screen.findByText('The season is over. See you in August.')
})
test.each([['ru', 'Стоит сделать'], ['uz', 'Qilişga arziydi']] as const)('in %s', async (code, text) => {
  setLanguage(code)
  await ready()
  await screen.findByRole('heading', { name: text })
})
