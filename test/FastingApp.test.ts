// @vitest-environment happy-dom
import { render, waitFor, within } from '@testing-library/vue'
import { beforeEach, expect, test } from 'vitest'
import { fastMark, owedFasts, ramadan, saveMissed, missedBetween, setFast } from '../src/lib/fasting'
import { defaultsFor, saveSettings } from '../src/lib/prayer'
import App from '../src/ui/App.vue'
import { now, startApp, toast } from '../src/ui/state'
import { click, reset, screen } from './ui'

startApp()
beforeEach(() => reset(new Date(2026, 11, 31, 12)))
const open = (hash = '#/fasting') => {
  location.hash = hash
  dispatchEvent(new Event('hashchange'))
  return render(App)
}
const enter = (label: string | RegExp, value: string) => {
  const el = screen.getByLabelText(label) as HTMLInputElement
  el.value = value
  el.dispatchEvent(new Event('input')); el.dispatchEvent(new Event('change'))
}
const href = (name: string | RegExp) => screen.getByRole('link', { name }).getAttribute('href')

test('its tile in the menu counts the days to Ramadan and leads to it', () => {
  setFast('2026-02-18', 'missed')
  open('')
  expect(href(/^Fasting/)).toBe('#/fasting')
  screen.getByText('Ramadan in 39 days'); screen.getByText('1 fast to make up')
})
test('outside Ramadan, today can be a fast made up or a voluntary one', async () => {
  setFast('2026-02-18', 'missed')
  open()
  screen.getByText('39 days'); screen.getByText('until 8 February')
  expect(screen.queryByRole('button', { name: 'Missed' })).toBeNull()
  await click('Making up a fast')
  expect([fastMark('2026-12-31'), owedFasts()]).toEqual(['makeup', 0])
  expect((await screen.findByRole('button', { name: 'Making up a fast' })).getAttribute('aria-pressed')).toBe('true')
  await click('Clear')
  expect(fastMark('2026-12-31')).toBeUndefined()
})
test('in Ramadan, shows the day and its fasting hours, and asks how today goes', async () => {
  reset(new Date(2026, 1, 20, 12))
  saveSettings({ place: { city: 'tashkent' }, ...defaultsFor('UZ') })
  open()
  screen.getByText('Day 3'); screen.getByText('of 30')
  screen.getByText(/^Fast from \d\d:\d\d to \d\d:\d\d$/)
  await click('Missed')
  expect(owedFasts()).toBe(1)
  expect(toast.value!.text).toBe('Added to the fasts to make up')
  toast.value!.undo!()
  expect(owedFasts()).toBe(0)
})
test('in Ramadan, earlier days without a mark can be filled at once', async () => {
  reset(new Date(2026, 1, 20, 12))
  open()
  screen.getByText('2 earlier days are not marked')
  await click('I fasted on all of them')
  expect(['2026-02-18', '2026-02-19', '2026-02-20'].map(fastMark)).toEqual(['fasted', 'fasted', undefined])
  await waitFor(() => expect(screen.queryByText(/not marked$/)).toBeNull())
})
test('the first day of Ramadan can be moved to match the country', async () => {
  open()
  await click('Change the dates')
  await click('One day later')
  expect(ramadan(1448)).toMatchObject({ start: '2027-02-09', end: '2027-03-09' })
  await click('30 days', 'radio')
  expect(ramadan(1448)!.end).toBe('2027-03-10')
  await click('One day later')
  expect(await screen.findByRole('button', { name: 'One day later' })).toHaveProperty('disabled', true)
})
test('the calendar marks any past day, and shows which are in Ramadan', async () => {
  open('#/fasting/history/2026-02')
  screen.getByRole('heading', { name: 'February 2026' })
  await click('Wednesday 18 February, Ramadan, not marked')
  await click('Fasted')
  expect(fastMark('2026-02-18')).toBe('fasted')
  await click('Wednesday 18 February, Ramadan, Fasted')
  await click('Missed')
  await click('Monday 2 February, not marked')
  await click('Voluntary fast')
  expect(fastMark('2026-02-02')).toBe('extra')
  expect(href('Next month')).toBe('#/fasting/history/2026-03')
})
test('the calendar lists past Ramadans, where a number can be given and the rest filled', async () => {
  setFast('2026-02-18', 'fasted')
  open('#/fasting/history')
  await click(/^Ramadan 2026/)
  enter('Missed in all', '3')
  await waitFor(() => expect(owedFasts()).toBe(3))
  enter('Missed in all', '99')
  await waitFor(() => expect(owedFasts()).toBe(29))
})
test('calculates missed fasts from two dates, for each Ramadan', async () => {
  open('#/fasting/makeup')
  screen.getByText('No fasts to make up')
  await click(/^Calculate by dates/)
  const sheet = within(screen.getByRole('dialog'))
  enter('From', '2024-01-01'); enter('To', '2026-12-30')
  await sheet.findByText('89 fasts')
  sheet.getByText('3 Ramadans')
  enter(/^Ramadan 2025/, '4')
  await sheet.findByText('64 fasts')
  enter('The same number for each', '2')
  await sheet.findByText('6 fasts')
  await click('Add to make up')
  await screen.findByText('6 fasts to make up')
  expect(screen.getAllByRole('button', { name: /^Ramadan 202/ })).toHaveLength(3)
  toast.value!.undo!()
  await screen.findByText('No fasts to make up')
})
test('says so when there was no Ramadan between the dates', async () => {
  open('#/fasting/makeup')
  await click(/^Calculate by dates/)
  enter('From', '2026-05-01'); enter('To', '2026-12-30')
  await screen.findByText('There was no Ramadan between these dates.')
  expect(screen.getByRole('button', { name: 'Add to make up' })).toHaveProperty('disabled', true)
})
test('a fast made up is marked on its day', async () => {
  saveMissed(missedBetween('2026-01-01', '2026-02-19'))
  open('#/fasting/makeup')
  screen.getByText('2 fasts to make up')
  await click('I made up a fast')
  await click('Yesterday')
  await screen.findByText('1 fast to make up')
  expect(fastMark('2026-12-30')).toBe('makeup')
  await click('I made up a fast')
  // Yesterday is taken.
  expect(screen.getByRole('button', { name: 'Yesterday' })).toHaveProperty('disabled', true)
  enter('Another day', '2026-02-20')
  await screen.findByText('This day is in Ramadan. Choose a day outside it.')
  enter('Another day', '2026-12-01')
  await click('Save')
  await screen.findByText('No fasts to make up')
})
test('fasts owed from before can be typed in', async () => {
  open('#/fasting/makeup')
  enter('Fasts you still owe from before', '12')
  await screen.findByText('12 fasts to make up')
})
test('the two lists to make up lead to each other', () => {
  open('#/fasting/makeup')
  expect(href('Prayers')).toBe('#/prayer/makeup')
  now.value = new Date(2026, 11, 31, 12)
})
test('the page of today leads to the reminders', () => {
  open()
  expect(screen.getAllByRole('link', { name: 'Reminders' }).map(a => a.getAttribute('href'))).toEqual(['#/prayer/reminders', '#/prayer/reminders'])
})
