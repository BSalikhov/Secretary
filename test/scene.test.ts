// @vitest-environment happy-dom
import { render } from '@testing-library/vue'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { nextTick } from 'vue'
import { defaultsFor, saveSettings, setMark } from '../src/lib/prayer'
import { look, phaseOf, setLook, sunAt } from '../src/lib/scene'
import App from '../src/ui/App.vue'
import { now, startApp } from '../src/ui/state'
import { reset, screen } from './ui'

startApp()
const at = (time: string) => new Date(`2026-12-31T${time}:00+05:00`)
const inTashkent = () => saveSettings({ place: { city: 'tashkent' }, ...defaultsFor('UZ') })
const phase = () => document.documentElement.dataset.phase
beforeEach(() => { reset(new Date(2026, 11, 31, 12)); setLook('auto') })
afterEach(() => vi.unstubAllGlobals())

test('the sky follows the place\'s own sun: Fajr 06:23, sunrise 07:49, sunset 17:03, Isha 18:29', () => {
  inTashkent()
  expect(['05:00', '06:30', '08:20', '12:00', '16:30', '17:30', '19:00'].map(t => phaseOf(at(t))))
    .toEqual(['night', 'dawn', 'dawn', 'day', 'dusk', 'dusk', 'night'])
})
test('without a place it follows the clock', () => {
  const local = (h: number) => phaseOf(new Date(2027, 5, 1, h))
  expect([3, 6, 12, 18, 22].map(local)).toEqual(['night', 'dawn', 'day', 'dusk', 'night'])
})
test('the sun rises on the left, is highest at noon and sets on the right', () => {
  const [a, b, c] = [6.1, 12, 17.9].map(h => sunAt(new Date(2027, 5, 1, 0, h * 60)))
  expect(a!.x).toBeLessThan(b!.x); expect(b!.x).toBeLessThan(c!.x)
  expect(b!.y).toBeLessThan(a!.y); expect(b!.y).toBeLessThan(c!.y)
  expect(a!.moon).toBe(false)
  expect(sunAt(new Date(2027, 5, 1, 23)).moon).toBe(true)
})
test('a chosen sky stays, is remembered, and automatic comes back', async () => {
  render(App)
  await nextTick()
  expect(phase()).toBe('day')
  setLook('night'); await nextTick()
  expect(phase()).toBe('night')
  expect(localStorage.getItem('secretary.look')).toBe('night')
  setLook('auto'); await nextTick()
  expect(phase()).toBe('day')
  expect(look.value).toBe('auto')
})
test('a device in dark mode gets the night, unless another sky is chosen', async () => {
  vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('dark'), addEventListener() {} }))
  const { darkDevice } = await import('../src/lib/scene')
  darkDevice.value = true
  render(App); await nextTick()
  expect(phase()).toBe('night')
  setLook('dusk'); await nextTick()
  expect(phase()).toBe('dusk')
  darkDevice.value = false
})
test('each prayer prayed today lights its lantern on the trail, and all five raise the flag', async () => {
  const { container } = render(App)
  const lit = () => [...container.querySelectorAll('.scene .lantern')].map(a => a.classList.contains('lit'))
  const flag = () => !!container.querySelector('.scene .flag')
  expect(lit()).toEqual([false, false, false, false, false])
  setMark('2026-12-31', 'fajr', 'ontime'); setMark('2026-12-31', 'dhuhr', 'missed'); setMark('2026-12-31', 'asr', 'late')
  await nextTick()
  expect(lit()).toEqual([true, false, true, false, false])
  expect(flag()).toBe(false)
  for (const p of ['dhuhr', 'maghrib', 'isha'] as const) setMark('2026-12-31', p, 'ontime')
  await nextTick()
  expect(flag()).toBe(true)
})
test('the menu greets by the time of day', async () => {
  render(App)
  screen.getByRole('heading', { name: 'Good afternoon' })
  now.value = new Date(2026, 11, 31, 6)
  await screen.findByRole('heading', { name: 'Good morning' })
})
test('the sky can be chosen in Settings', async () => {
  location.hash = '#/settings'; dispatchEvent(new Event('hashchange'))
  render(App)
  ;(await screen.findByRole('radio', { name: 'Sunset' })).click()
  await nextTick()
  expect(look.value).toBe('dusk')
})
