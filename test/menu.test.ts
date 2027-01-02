// @vitest-environment happy-dom
import { fireEvent, render, waitFor } from '@testing-library/vue'
import { beforeEach, expect, test, vi } from 'vitest'
import { inMenuOrder, moveInMenu } from '../src/lib/menu'
import { getRecord, put } from '../src/lib/store'
import App from '../src/ui/App.vue'
import { addBook } from '../src/lib/books'
import { click, reset, screen } from './ui'

beforeEach(() => reset())
const tiles = () => screen.getAllByRole('listitem').map(li => li.querySelector('a')!.getAttribute('href'))
const grip = (name: string) => screen.getByRole('button', { name: new RegExp(`^Reorder ${name}`) })

test('keeps the built-in order until it is changed', () => {
  expect(inMenuOrder(['a', 'b', 'c'])).toEqual(['a', 'b', 'c'])
  moveInMenu(['a', 'b', 'c'], 2, 0)
  expect(inMenuOrder(['a', 'b', 'c'])).toEqual(['c', 'a', 'b'])
})
test('an app added later comes last, and one that is gone is ignored', () => {
  moveInMenu(['a', 'b', 'c'], 2, 0)
  expect(inMenuOrder(['a', 'new', 'c'])).toEqual(['c', 'a', 'new'])
  put({ id: 'menu', type: 'menu', order: 'broken' })
  expect(inMenuOrder(['a', 'b'])).toEqual(['a', 'b'])
})
test('the handles show only after Edit, and go away with Done', async () => {
  addBook({ title: 'Sapiens', unit: 'page', total: 400, from: 10, state: 'reading' }, '2026-12-31')
  render(App)
  const handles = () => screen.queryAllByRole('button', { name: /^Reorder/ }).length
  expect(handles()).toBe(0)
  await click('Edit')
  expect([handles(), screen.queryByRole('button', { name: 'Edit' })]).toEqual([5, null])
  // Nothing opens by accident while tiles are moved.
  expect(screen.queryByRole('button', { name: 'Update page' })).toBeNull()
  await click(/^Planner/, 'link')
  expect(location.hash).toBe('')
  await click('Done')
  expect(handles()).toBe(0)
  screen.getByRole('button', { name: 'Update page' })
  await click(/^Planner/, 'link')
  expect(location.hash).toBe('#/today')
})
test('tiles are sorted with the arrow keys, and the order is a record that syncs', async () => {
  render(App)
  await click('Edit')
  expect(tiles()).toEqual(['#/today', '#/prayer', '#/fasting', '#/books', '#/quran'])
  grip('Fasting').focus()
  await fireEvent.keyDown(grip('Fasting'), { key: 'ArrowUp' })
  await waitFor(() => expect(tiles()).toEqual(['#/today', '#/fasting', '#/prayer', '#/books', '#/quran']))
  expect(document.activeElement).toBe(grip('Fasting'))
  await fireEvent.keyDown(grip('Fasting'), { key: 'ArrowLeft' })
  await waitFor(() => expect(tiles()).toEqual(['#/fasting', '#/today', '#/prayer', '#/books', '#/quran']))
  expect(getRecord('menu')).toMatchObject({ type: 'menu', order: ['fasting', 'today', 'prayer', 'books', 'quran'] })
})
test('in a grid, a tile is dragged to the place nearest to it', async () => {
  render(App)
  await click('Edit')
  // Two columns: the planner and prayer above, fasting and books below.
  screen.getAllByRole('listitem').forEach((li, n) => { li.getBoundingClientRect = () => new DOMRect(n % 2 * 300, Math.floor(n / 2) * 200, 280, 180) })
  const at = (type: string, x: number, y: number) => fireEvent(grip('Fasting'), new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1, isPrimary: true, bubbles: true }))
  await at('pointerdown', 260, 300)
  await at('pointermove', 550, 110)
  expect(screen.getAllByRole('listitem')[1]!.style.translate).toBe('-300px 200px')
  await at('pointerup', 550, 110)
  await waitFor(() => expect(tiles()).toEqual(['#/today', '#/fasting', '#/prayer', '#/books', '#/quran']))
})
test('the menu shows as a list, compact or as icons, and this device remembers it', async () => {
  addBook({ title: 'Sapiens', unit: 'page', total: 400, from: 10, state: 'reading' }, '2026-12-31')
  const { container } = render(App)
  const list = () => container.querySelector('.apps')!.className
  const view = (name: string) => screen.getByRole<HTMLInputElement>('radio', { name })
  const update = () => screen.queryByRole('button', { name: 'Update page' })
  screen.getByRole('group', { name: 'How the menu looks' })
  expect([view('List').checked, list(), !!update()]).toEqual([true, 'apps list', true])
  await click('Compact', 'radio')
  expect([view('Compact').checked, list(), !!update()]).toEqual([true, 'apps compact', false])
  await click('Icons', 'radio')
  expect([list(), !!update(), localStorage.getItem('secretary.menuView')]).toEqual(['apps icons', false, 'icons'])
  // The order can be changed in every view.
  await click('Edit')
  grip('Fasting').focus()
  await fireEvent.keyDown(grip('Fasting'), { key: 'ArrowLeft' })
  await waitFor(() => expect(tiles().slice(0, 3)).toEqual(['#/today', '#/fasting', '#/prayer']))
  await click('List', 'radio')
  expect(list()).toBe('apps list editing')
})
test('a saved view that is not known falls back to the list', async () => {
  localStorage.setItem('secretary.menuView', 'broken')
  vi.resetModules()
  expect((await import('../src/lib/menu')).menuView.value).toBe('list')
  localStorage.setItem('secretary.menuView', 'compact')
  vi.resetModules()
  expect((await import('../src/lib/menu')).menuView.value).toBe('compact')
})
