// @vitest-environment happy-dom
import { render } from '@testing-library/vue'
import { beforeEach, expect, test, vi } from 'vitest'
import { addItem } from '../src/lib/items'
import { getRecord, put } from '../src/lib/store'
import { now, toast } from '../src/ui/state'
import ReviewPage from '../src/ui/ReviewPage.vue'
import { byTitle, click, pick, reset, screen, type } from './ui'

beforeEach(() => reset())
const show = (step: number, year = '2026') => render(ReviewPage, { props: { route: [year, String(step)] } })
const goal = (title: string, extra = {}) => addItem({ title, horizon: 'year', period: '2026', ...extra })

test('opens the year that is ending, and still does on 1 January', () => {
  render(ReviewPage)
  screen.getByRole('heading', { name: '2026 in review' })
})
test('on 1 January the year to review is the one that ended', () => {
  now.value = new Date(2027, 0, 1)
  render(ReviewPage)
  screen.getByRole('heading', { name: '2026 in review' })
})
test('records what you did', async () => {
  show(1)
  await type('Something you did', 'Shipped a site{Enter}')
  expect(byTitle('Shipped a site')).toMatchObject({ state: 'done', horizon: 'year', period: '2026' })
  await click('Remove Shipped a site')
  expect(byTitle('Shipped a site')).toBeUndefined()
  toast.value!.undo!()
  expect(byTitle('Shipped a site')).toBeDefined()
})
test('something unfinished can be carried to next year', async () => {
  show(1)
  await type('Something unfinished', 'Learn backend{Enter}')
  await click('Carry Learn backend to 2027')
  screen.getByText('Carried to 2027')
  render(ReviewPage, { props: { route: ['2026', '4'] } })
  screen.getByRole('checkbox', { name: /Learn backend/ })
})
test('something unfinished can be let go or marked done', async () => {
  goal('Marathon'); goal('Visa')
  show(1)
  await click('Let Marathon go')
  await click('Visa is done')
  expect(byTitle('Marathon').state).toBe('dropped')
  expect(byTitle('Visa').state).toBe('done')
})
test('rates areas, and the plan names the low ones', async () => {
  show(2)
  await click('Faith: Weak', 'radio')
  await click('Money: Strong', 'radio')
  expect(getRecord('review:2026')?.ratings).toEqual({ faith: 2, money: 5 })
  render(ReviewPage, { props: { route: ['2026', '4'] } })
  screen.getByText(/You scored Faith low\./)
})
test('keeps answers', async () => {
  show(3)
  await type('What did you learn about yourself?', 'Rest')
  await type('What was hard, and how did you get through it?', 'Rent')
  expect(getRecord('review:2026')?.answers).toEqual({ learned: 'Rest', hard: 'Rent' })
})
test('sets the intention, a goal and its first step in January', async () => {
  show(4)
  await type('Your intention for 2027', 'Finish')
  expect(getRecord('intention:2027')?.text).toBe('Finish')
  await pick('Area for the new goal', 'Learning')
  await type('Add a goal for next year', 'Backend{Enter}')
  await type('First step for Backend', 'Node API{Enter}')
  expect(byTitle('Node API')).toMatchObject({ horizon: 'month', period: '2027-01', parentId: byTitle('Backend').id, area: 'learning' })
})
test('an empty summary points to the start', () => {
  show(5)
  expect(screen.getByRole('link', { name: 'what happened' }).getAttribute('href')).toBe('#/review/2026/1')
})
test('summarises, copies and finishes', async () => {
  goal('Shipped', { state: 'done' }); goal('Marathon', { state: 'dropped' })
  goal('Backend', { period: '2027' })
  put({ id: 'review:2026', type: 'review', ratings: { health: 4 }, answers: { learned: 'Rest\nmore', hard: '  ' } })
  const { getByText } = show(5)
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  await click('Copy summary')
  vi.unstubAllGlobals()
  expect(writeText.mock.calls[0]![0]).toBe([
    '2026 in review', 'Done in 2026\n- Shipped', 'Areas of life\n- Health: Good', 'What did you learn about yourself?\n- Rest\nmore',
    'Let go\n- Marathon', 'Goals for 2027\n- Backend'].join('\n\n'))
  await click('Finish 2026 review')
  expect(getRecord('review:2026')?.finished).toBe(true)
  expect(getByText('Open 2027').getAttribute('href')).toBe('#/plan/year/2027')
})
test('shows the text to copy by hand when the clipboard is blocked', async () => {
  goal('Shipped', { state: 'done' })
  show(5)
  vi.stubGlobal('navigator', { clipboard: { writeText: () => Promise.reject(new Error('denied')) } })
  await click('Copy summary')
  vi.unstubAllGlobals()
  expect(await screen.findByLabelText('Summary text to copy')).toHaveProperty('value', '2026 in review\n\nDone in 2026\n- Shipped')
})
test('steps link forward and back', () => {
  show(4)
  expect(screen.getByRole('link', { name: 'Next: Summary' }).getAttribute('href')).toBe('#/review/2026/5')
  expect(screen.getByRole('link', { name: 'Back' }).getAttribute('href')).toBe('#/review/2026/3')
})
test('shows how far through the review you are', () => {
  show(2)
  screen.getByText('Step 2 of 5: Areas of life')
  expect(screen.getByRole('link', { name: 'Areas of life' }).getAttribute('aria-current')).toBe('step')
})
test('entries in the review can be edited', async () => {
  goal('Shiped', { state: 'done' })
  show(1)
  await click('Edit Shiped')
  await type('Name', 'Shipped')
  await click('Close')
  screen.getByRole('button', { name: 'Edit Shipped' })
})
test('first steps can be edited', async () => {
  const id = addItem({ title: 'Backend', horizon: 'year', period: '2027' })
  addItem({ title: 'Node', horizon: 'month', period: '2027-01', parentId: id })
  show(4)
  await click('Edit Node')
  await type('Description', 'Build an API')
  expect(byTitle('Node').note).toBe('Build an API')
})
