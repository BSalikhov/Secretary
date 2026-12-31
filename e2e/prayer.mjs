// The prayer app, in Tashkent on 31 December 2026.
import assert from 'node:assert/strict'
import { device, go, run, seen, shot } from './app.mjs'

const TASHKENT = { timezoneId: 'Asia/Tashkent', hasTouch: true, isMobile: true }
const ONE_PM = '2026-12-31T08:00:00Z'
const tap = (p, name) => p.getByRole('button', { name }).tap()
/** Marks two weeks through storage, as a history to look at. */
const history = p => p.evaluate(() => {
  const s = JSON.parse(localStorage['secretary.data'])
  const names = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']
  for (let d = 8; d <= 30; d++) names.forEach((prayer, i) => {
    const day = `2026-12-${String(d).padStart(2, '0')}`, n = (d * 7 + i * 3) % 11, id = `prayer:${day}:${prayer}`
    if (d === 30 && i > 2) return
    s.records[id] = { id, type: 'prayer', day, prayer, updatedAt: 1, mark: i === 0 && n < 4 ? 'missed' : n === 5 ? 'late' : n === 6 ? 'missed' : 'ontime' }
    s.dirty.push(id)
  })
  localStorage['secretary.data'] = JSON.stringify(s)
})

await run('prayer', async () => {
  const phone = await device(ONE_PM, { ...TASHKENT, permissions: ['geolocation'], geolocation: { latitude: 41.3111, longitude: 69.2797 } })
  await phone.getByRole('link', { name: /^Prayer/ }).tap()
  await phone.getByRole('heading', { name: 'Where do you pray?' }).waitFor()
  await shot(phone, 'prayer-setup')
  await tap(phone, 'Use my location')
  await seen(phone, 'in 2 h 22 min')
  await tap(phone, /^Dhuhr/)
  await phone.getByRole('button', { name: /^Dhuhr On time/ }).waitFor()
  await tap(phone, /^Fajr/)
  await shot(phone, 'prayer-ask')
  await tap(phone, 'Late')
  await phone.getByRole('button', { name: /^Fajr Late/ }).waitFor()
  assert.ok(await phone.getByRole('button', { name: /^Asr/ }).isDisabled())

  await history(phone); await phone.reload()
  await seen(phone, 'Yesterday: 2 not marked')
  await shot(phone, 'prayer-today')
  await phone.getByText('Yesterday: 2 not marked').tap()
  await tap(phone, 'The rest were on time')
  await seen(phone, 'Marked on time')
  await shot(phone, 'prayer-yesterday')
  await go(phone, '/prayer/history'); await seen(phone, 'By prayer'); await shot(phone, 'prayer-history')
  await go(phone, '/prayer/makeup')
  await tap(phone, 'I made up one: Fajr'); await seen(phone, 'Fajr made up')
  await shot(phone, 'prayer-makeup')
  await go(phone, '/prayer/times'); await tap(phone, 'Fajr: one minute later'); await seen(phone, '+1')
  await shot(phone, 'prayer-times')
  await go(phone, '/'); await seen(phone, 'Asr in 2 h 22 min'); await shot(phone, 'home-two')

  // Marks and settings reach another device, and work without a connection
  const connect = async (p) => {
    await go(p, '/settings')
    await p.getByLabel('Sync key').fill('e2e-key'); await p.getByRole('button', { name: 'Connect' }).click()
    await p.getByText('Up to date').waitFor()
  }
  await connect(phone)
  const laptop = await device('2026-12-31T11:00:00Z', { timezoneId: 'Asia/Tashkent', viewport: { width: 1280, height: 800 }, colorScheme: 'dark' })
  await connect(laptop)
  await go(laptop, '/prayer')
  await laptop.getByRole('button', { name: /^Fajr Late/ }).waitFor()
  await laptop.getByRole('button', { name: /^Asr Now, until/ }).waitFor()
  await shot(laptop, 'prayer-laptop')
  await go(laptop, '/prayer/history'); await laptop.waitForTimeout(100); await shot(laptop, 'prayer-history-laptop')
  await phone.evaluate(() => navigator.serviceWorker.ready); await phone.reload()
  await phone.context().setOffline(true); await phone.reload()
  await go(phone, '/prayer'); await seen(phone, 'in 2 h 22 min')

  // Smallest phone, in every language
  for (const locale of ['en-GB', 'ru-RU', 'uz-UZ']) {
    const p = await device(ONE_PM, { ...TASHKENT, viewport: { width: 320, height: 640 }, locale })
    const code = locale.slice(0, 2)
    await go(p, '/prayer'); await p.waitForTimeout(100); await shot(p, `${code}-prayer-setup`)
    await p.locator('.place select').selectOption('tashkent')
    await p.locator('.prayer .tap').first().tap(); await p.waitForTimeout(100); await shot(p, `${code}-prayer`)
    await p.locator('.answers .missed').tap()
    for (const h of ['history', 'makeup', 'times']) { await go(p, `/prayer/${h}`); await p.waitForTimeout(100); await shot(p, `${code}-prayer-${h}`) }
    await go(p, '/'); await p.waitForTimeout(100); await shot(p, `${code}-home-two`)
  }
})
