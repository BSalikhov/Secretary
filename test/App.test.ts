// @vitest-environment happy-dom
import userEvent from '@testing-library/user-event'
import { render, waitFor } from '@testing-library/vue'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import worker from '../worker/index'
import { addItem } from '../src/lib/items'
import { exportBackup, getState } from '../src/lib/store'
import { forget } from '../src/lib/sync'
import App from '../src/ui/App.vue'
import { showToast, startApp } from '../src/ui/state'
import { d1 } from './d1'
import { byTitle, click, pick, reset, screen, type } from './ui'

startApp()
beforeEach(() => reset())
afterEach(() => { forget(); vi.unstubAllGlobals(); vi.restoreAllMocks() })
const open = async (hash = '#/today') => {
  location.hash = hash
  dispatchEvent(new Event('hashchange'))
  render(App)
}

test('shows the page in the address', async () => {
  await open('#/plan/month/2027-01')
  screen.getByRole('heading', { name: 'January 2027' })
  expect(screen.getByRole('link', { name: 'Plan' }).getAttribute('aria-current')).toBe('page')
})
test('quick add puts a task on the chosen day and stays open for the next', async () => {
  await open()
  await click('New')
  await click('Tomorrow', 'radio')
  await type('What do you want to do?', 'Buy dates{Enter}')
  expect(byTitle('Buy dates')).toMatchObject({ horizon: 'day', period: '2027-01-01' })
  screen.getByText('Added to tomorrow')
  await type('What do you want to do?', 'Call home{Enter}')
  expect(byTitle('Call home').period).toBe('2027-01-01')
})
test('quick add can set a goal and an area', async () => {
  const goal = addItem({ title: 'Backend', horizon: 'year', period: '2027' })
  await open()
  await click('New')
  await click('This week', 'radio')
  await pick('Serves the goal', 'Backend (next year)')
  await pick('Area of life', 'Learning')
  await type('What do you want to do?', 'Node{Enter}')
  expect(byTitle('Node')).toMatchObject({ horizon: 'week', parentId: goal, area: 'learning' })
})
test('changing to a longer period drops a goal that no longer fits', async () => {
  addItem({ title: 'Backend', horizon: 'year', period: '2027' })
  await open()
  await click('New')
  await pick('Serves the goal', 'Backend (next year)')
  await click('5 to 10 years', 'radio')
  await type('What do you want to do?', 'Own business{Enter}')
  expect(byTitle('Own business').parentId).toBeUndefined()
})
test('quick add starts from the period on screen', async () => {
  await open('#/plan/year/2027')
  await click('New')
  expect(screen.getByRole('radio', { name: '2027' })).toHaveProperty('checked', true)
})
test('N opens quick add, but not while typing', async () => {
  await open()
  await type('Add a task for today', 'n')
  expect(screen.queryByRole('dialog')).toBeNull()
  ;(document.activeElement as HTMLElement).blur()
  await userEvent.keyboard('n')
  screen.getByRole('dialog', { name: 'New plan' })
})
test('a message offers undo once', async () => {
  const undo = vi.fn()
  await open()
  showToast('Deleted', undo)
  await screen.findByText('Deleted')
  await click('Undo')
  expect(undo).toHaveBeenCalledOnce()
  expect(screen.queryByText('Deleted')).toBeNull()
})

const file = (text: string) => new File([text], 'secretary-2026-12-31.json', { type: 'application/json' })
test('restores a file after asking, with undo', async () => {
  addItem({ title: 'Kept', horizon: 'year', period: '2027' })
  const backup = exportBackup()
  addItem({ title: 'Later', horizon: 'year', period: '2027' })
  await open('#/settings')
  await userEvent.upload(screen.getByLabelText('Restore from a file'), file(backup))
  await screen.findByText(/It has 1 plan or goal/)
  expect(byTitle('Later')).toBeDefined()
  await click('Replace everything')
  expect(byTitle('Later')).toBeUndefined()
  await click('Undo')
  expect(byTitle('Later')).toBeDefined()
})
test('refuses a wrong file', async () => {
  addItem({ title: 'Kept', horizon: 'year', period: '2027' })
  await open('#/settings')
  await userEvent.upload(screen.getByLabelText('Restore from a file'), file('hello'))
  expect((await screen.findByRole('alert')).textContent).toContain('not a Secretary backup')
  expect(byTitle('Kept')).toBeDefined()
})
test('saves a backup file and says when', async () => {
  const names: string[] = []
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) { names.push(this.download) })
  await open('#/settings')
  screen.getByText(/You have not saved a backup/)
  await click('Save a backup')
  await screen.findByText(/^Last saved/)
  expect(names).toEqual([expect.stringMatching(/^secretary-\d{4}-\d\d-\d\d\.json$/)])
})
test('connects to the server, reports a wrong key, and restores a server backup', async () => {
  const env = { DB: d1(), SYNC_KEY: 'k' }
  vi.stubGlobal('fetch', (p: string, init: RequestInit) => worker.fetch(new Request('https://x' + p, init), env))
  addItem({ title: 'Kept', horizon: 'year', period: '2027' })
  await open('#/account')
  await type('Sync key', 'wrong')
  await click('Connect')
  expect((await screen.findByRole('alert')).textContent).toContain('refused this sync key')
  await type('Sync key', 'k')
  await click('Connect')
  await screen.findByRole('heading', { name: 'Choose a name and password' })
  location.hash = '#/settings'
  dispatchEvent(new Event('hashchange'))
  await screen.findByText(/^Up to date/)
  expect(getState().dirty).toEqual([])
  addItem({ title: 'Later', horizon: 'year', period: '2027' })
  await click('Sync now')
  await waitFor(() => expect(getState().dirty).toEqual([]))
  await click('Show server backups')
  await click(/^Restore 20/)
  await click('Replace everything')
  expect(byTitle('Later')).toBeUndefined()
  expect(byTitle('Kept')).toBeDefined()
})
test('a copy without a server says so instead of offering to sign in', async () => {
  vi.stubEnv('VITE_NO_SERVER', '1')
  await open('#/settings')
  vi.unstubAllEnvs()
  screen.getByText(/This copy of the app has no server/)
  expect(screen.queryByRole('link', { name: 'Sign in' })).toBeNull()
  screen.getByRole('button', { name: 'Save a backup' })
})
test('quick add takes an optional description, and clears it for the next task', async () => {
  await open()
  await click('New')
  await type('Description (optional)', 'Ask about fees')
  await type('What do you want to do?', 'Call bank{Enter}')
  expect(byTitle('Call bank').note).toBe('Ask about fees')
  await type('What do you want to do?', 'Gym{Enter}')
  expect(byTitle('Gym').note).toBeUndefined()
})
const href = (name: string | RegExp) => screen.getByRole('link', { name }).getAttribute('href')
test('the main page is a menu of apps, with the planner and its day at a glance', async () => {
  addItem({ title: 'Call the bank', horizon: 'day', period: '2026-12-31', percent: 50 })
  addItem({ title: 'Read', horizon: 'day', period: '2026-12-31' })
  await open('')
  expect(screen.getAllByRole('listitem')).toHaveLength(3)
  expect(href(/^Planner/)).toBe('#/today')
  screen.getByText('2 open today, 25% done')
  screen.getByText('Call the bank, Read')
  expect(href('Settings')).toBe('#/settings')
  expect(screen.queryByRole('button', { name: 'New' })).toBeNull()
})
test('the planner tile tells an empty day from a finished one', async () => {
  await open('')
  await screen.findByText('Nothing planned today')
  addItem({ title: 'Read', horizon: 'day', period: '2026-12-31', state: 'done', doneOn: '2026-12-31' })
  await screen.findByText('All done today')
})
test('an unknown address opens the menu', async () => {
  await open('#/nowhere')
  expect(href(/^Planner/)).toBe('#/today')
})
test('every planner page and the settings have a back arrow to the menu', async () => {
  await open('#/today')
  for (const hash of ['#/today', '#/plan/month', '#/review', '#/settings', '#/prayer', '#/prayer/history', '#/prayer/makeup', '#/prayer/times']) {
    location.hash = hash
    dispatchEvent(new Event('hashchange'))
    await waitFor(() => expect(href('Back to menu')).toBe('#/'))
  }
})
test('Goals in the bar opens this year\'s goals', async () => {
  await open('#/plan/week')
  expect(href('Goals')).toBe('#/plan/year')
  const current = (name: string) => screen.getByRole('link', { name }).getAttribute('aria-current')
  expect([current('Plan'), current('Goals')]).toEqual(['page', null])
  for (const h of ['year/2027', 'later']) {
    location.hash = `#/plan/${h}`
    dispatchEvent(new Event('hashchange'))
    await waitFor(() => expect([current('Plan'), current('Goals')]).toEqual([null, 'page']))
  }
})
test('N does nothing outside the planner', async () => {
  await open('')
  await userEvent.keyboard('n')
  location.hash = '#/today'
  dispatchEvent(new Event('hashchange'))
  await screen.findByRole('button', { name: 'New' })
  expect(screen.queryByRole('dialog')).toBeNull()
})
