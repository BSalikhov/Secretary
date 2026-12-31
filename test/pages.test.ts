// @vitest-environment happy-dom
import { render } from '@testing-library/vue'
import { beforeEach, expect, test } from 'vitest'
import { addItem } from '../src/lib/items'
import { getRecord, put } from '../src/lib/store'
import PlanPage from '../src/ui/PlanPage.vue'
import TodayPage from '../src/ui/TodayPage.vue'
import { byTitle, reset, screen, type } from './ui'

beforeEach(() => reset())
const plan = (...route: string[]) => render(PlanPage, { props: { route } })
const link = (name: string | RegExp) => screen.getByRole('link', { name }).getAttribute('href')

test('Today shows the date with today\'s and this week\'s lists', async () => {
  render(TodayPage)
  screen.getByRole('heading', { name: 'Thursday 31 December' })
  await type('Add a task for this week', 'Gym{Enter}')
  expect(byTitle('Gym').period).toBe('2026-W53')
})
test('the dial links to each period, with how much is gone and done', () => {
  addItem({ title: 'a', horizon: 'day', period: '2026-12-31', state: 'done', doneOn: '2026-12-31' })
  addItem({ title: 'b', horizon: 'day', period: '2026-12-31', percent: 30 })
  addItem({ title: 'c', horizon: 'day', period: '2026-12-31', state: 'dropped' })
  render(TodayPage)
  expect(link('Today 50% gone 65% done')).toBe('#/plan/day/2026-12-31')
  expect(link('2026 99% gone No plans')).toBe('#/plan/year/2026')
})
test('Today invites the year review in December and January until it is finished', async () => {
  const { unmount } = render(TodayPage)
  expect(link(/^Close 2026, open 2027/)).toBe('#/review/2026')
  put({ id: 'review:2026', type: 'review' })
  await screen.findByText('Continue your 2026 review')
  put({ id: 'review:2026', finished: true })
  unmount()
  render(TodayPage)
  expect(screen.queryByText(/review/)).toBeNull()
})
test('no review invitation in spring', () => {
  reset(new Date(2027, 3, 1))
  render(TodayPage)
  expect(screen.queryByText(/Close 2026/)).toBeNull()
})
test('Today shows this year\'s intention', () => {
  put({ id: 'intention:2027', type: 'note', text: 'Finish things' })
  const { unmount } = render(TodayPage)
  expect(screen.queryByText('Finish things')).toBeNull()
  unmount()
  reset(new Date(2027, 0, 1))
  put({ id: 'intention:2027', type: 'note', text: 'Finish things' })
  render(TodayPage)
  screen.getByText('Finish things')
})
test('Plan opens this week and pages to the next', () => {
  plan()
  screen.getByRole('heading', { name: '28 Dec to 3 Jan' })
  expect(link('Next week')).toBe('#/plan/week/2027-W01')
  expect(screen.queryByRole('link', { name: 'Now' })).toBeNull()
})
test('Plan shows a chosen period and the way back to now', () => {
  plan('month', '2027-01')
  screen.getByRole('heading', { name: 'January 2027' })
  screen.getByText('Next month')
  expect(link('Now')).toBe('#/plan/month')
})
test('a broken link falls back to the current period', () => {
  plan('month', 'nonsense')
  screen.getByRole('heading', { name: 'December 2026' })
})
test('the long horizon has no pager', () => {
  plan('later')
  screen.getByRole('heading', { name: 'The next 5 to 10 years' })
  expect(screen.queryByRole('link', { name: /^Next/ })).toBeNull()
})
test('notes are kept per period', async () => {
  plan('year', '2027')
  await type('Notes', 'slow down')
  expect(getRecord('note:year:2027')?.text).toBe('slow down')
})
test('the week strip links each day and counts its open tasks', () => {
  addItem({ title: 'a', horizon: 'day', period: '2027-01-01' })
  render(TodayPage)
  expect(link('Friday 1 January, 1 open')).toBe('#/plan/day/2027-01-01')
  expect(link('Monday 28 December')).toBe('#/plan/day/2026-12-28')
  expect(screen.getByRole('link', { name: 'Thursday 31 December' }).getAttribute('aria-current')).toBe('date')
})
