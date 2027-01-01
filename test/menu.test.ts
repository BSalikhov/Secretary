// @vitest-environment happy-dom
import { fireEvent, render, waitFor } from '@testing-library/vue'
import { beforeEach, expect, test } from 'vitest'
import { inMenuOrder, moveInMenu } from '../src/lib/menu'
import { getRecord, put } from '../src/lib/store'
import App from '../src/ui/App.vue'
import { reset, screen } from './ui'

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
test('tiles are sorted with the arrow keys, and the order is a record that syncs', async () => {
  render(App)
  expect(tiles()).toEqual(['#/today', '#/prayer', '#/fasting', '#/books', '#/fantasy', '#/quran'])
  grip('Fasting').focus()
  await fireEvent.keyDown(grip('Fasting'), { key: 'ArrowUp' })
  await waitFor(() => expect(tiles()).toEqual(['#/today', '#/fasting', '#/prayer', '#/books', '#/fantasy', '#/quran']))
  expect(document.activeElement).toBe(grip('Fasting'))
  await fireEvent.keyDown(grip('Fasting'), { key: 'ArrowLeft' })
  await waitFor(() => expect(tiles()).toEqual(['#/fasting', '#/today', '#/prayer', '#/books', '#/fantasy', '#/quran']))
  expect(getRecord('menu')).toMatchObject({ type: 'menu', order: ['fasting', 'today', 'prayer', 'books', 'fantasy', 'quran'] })
})
test('in a grid, a tile is dragged to the place nearest to it', async () => {
  render(App)
  // Two columns: the planner and prayer above, fasting and books below.
  screen.getAllByRole('listitem').forEach((li, n) => { li.getBoundingClientRect = () => new DOMRect(n % 2 * 300, Math.floor(n / 2) * 200, 280, 180) })
  const at = (type: string, x: number, y: number) => fireEvent(grip('Fasting'), new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1, isPrimary: true, bubbles: true }))
  await at('pointerdown', 260, 300)
  await at('pointermove', 550, 110)
  expect(screen.getAllByRole('listitem')[1]!.style.translate).toBe('-300px 200px')
  await at('pointerup', 550, 110)
  await waitFor(() => expect(tiles()).toEqual(['#/today', '#/fasting', '#/prayer', '#/books', '#/fantasy', '#/quran']))
})
