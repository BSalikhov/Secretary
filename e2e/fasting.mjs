// The make-up calculators and the fasting app, in Tashkent.
import assert from 'node:assert/strict'
import { connect, device, go, run, seen, shot } from './app.mjs'

const PHONE = { timezoneId: 'Asia/Tashkent', hasTouch: true, isMobile: true }
const WINTER = '2026-12-31T08:00:00Z', RAMADAN = '2027-02-20T08:00:00Z'
const tap = (p, name) => p.getByRole('button', { name }).first().tap()
const settle = p => p.waitForTimeout(350)
/** A sheet is taller than the screen, so its parts are seen by scrolling it. */
const sheetShots = async (p, name) => {
  await settle(p); await shot(p, name)
  const wide = await p.locator('.sheet').evaluate(s => s.scrollWidth - s.clientWidth)
  assert.ok(wide <= 0, `${name} scrolls sideways by ${wide}px`)
  if (await p.locator('.sheet').evaluate(s => { const more = s.scrollHeight > s.clientHeight + 4; s.scrollTop = 9999; return more })) await shot(p, `${name}-end`)
}

await run('fasting', async () => {
  // Skipped prayers, from two dates
  const phone = await device(WINTER, PHONE)
  await go(phone, '/prayer/makeup'); await seen(phone, 'Nothing to make up'); await shot(phone, 'makeup-empty')
  await tap(phone, /^Calculate by dates/); await settle(phone); await shot(phone, 'calc-start')
  await phone.getByLabel('From', { exact: true }).fill('2021-01-01'); await phone.getByLabel('To', { exact: true }).fill('2023-12-31')
  await seen(phone, '5,475 prayers')
  await phone.locator('.five label').nth(1).tap()
  await phone.getByText('Half', { exact: true }).tap()
  await seen(phone, '2,192 prayers')
  await sheetShots(phone, 'calc-prayers')
  await tap(phone, 'Add to make up')
  await seen(phone, '2,192 prayers to make up')
  // An overlapping period adds only its new days
  await tap(phone, /^Calculate by dates/)
  await phone.getByLabel('From', { exact: true }).fill('2023-12-01'); await phone.getByLabel('To', { exact: true }).fill('2024-01-10')
  await seen(phone, '81 prayers'); await sheetShots(phone, 'calc-overlap')
  await tap(phone, 'Add to make up'); await seen(phone, '2,273 prayers to make up')
  await tap(phone, 'I made up one: Fajr'); await seen(phone, '2,272 prayers to make up')
  await settle(phone); await shot(phone, 'makeup-periods')

  // Missed fasts, Ramadan by Ramadan
  await phone.getByRole('link', { name: 'Fasts', exact: true }).tap(); await seen(phone, 'No fasts to make up')
  await shot(phone, 'fasts-empty')
  await tap(phone, /^Calculate by dates/)
  await phone.getByLabel('From', { exact: true }).fill('2022-01-01')
  await seen(phone, '148 fasts')
  await phone.getByLabel('The same number for each').fill('3')
  await phone.getByLabel(/^Ramadan 2024/).fill('10')
  await seen(phone, '22 fasts'); await sheetShots(phone, 'calc-fasts')
  await tap(phone, 'Add to make up'); await seen(phone, '22 fasts to make up')
  await tap(phone, 'I made up a fast'); await settle(phone); await shot(phone, 'fast-made'); await tap(phone, 'Today')
  await seen(phone, '21 fasts to make up'); await settle(phone); await shot(phone, 'fasts-makeup')
  await go(phone, '/fasting'); await seen(phone, '39 days'); await shot(phone, 'fasting-before')
  await go(phone, '/'); await seen(phone, 'Ramadan in 39 days'); await shot(phone, 'home-three')
  // Sorting the menu with a finger; it is kept after a reload and reaches the other device
  const tiles = p => p.locator('.apps h2').allTextContents()
  await shot(phone, 'menu'); await phone.getByRole('button', { name: 'Edit', exact: true }).tap()
  const g = await phone.getByRole('button', { name: /^Reorder Fasting/ }).boundingBox(), cdp = await phone.context().newCDPSession(phone)
  assert.ok(g.width >= 40 && g.height >= 40, 'the handle is too small to touch')
  const finger = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: g.x + 20, y }] })
  const from = g.y + g.height / 2, to = from - 2 * g.height
  await finger('touchStart', from)
  for (const part of [.25, .5, .75, .97]) await finger('touchMove', from + (to - from) * part)
  await settle(phone); await shot(phone, 'menu-sorting')
  await finger('touchEnd')
  assert.deepEqual(await tiles(phone), ['Fasting', 'Planner', 'Prayer', 'Books', 'Quran'])
  await phone.reload(); await seen(phone, 'Ramadan in 39 days')
  assert.deepEqual(await tiles(phone), ['Fasting', 'Planner', 'Prayer', 'Books', 'Quran'])

  // Another device gets everything, and both count what they make up
  await connect(phone)
  const laptop = await device(RAMADAN, { timezoneId: 'Asia/Tashkent', viewport: { width: 1280, height: 800 }, colorScheme: 'dark' })
  await connect(laptop)
  await go(laptop, '/'); await seen(laptop, 'Day 13 of 29 of Ramadan'); assert.deepEqual(await tiles(laptop), ['Fasting', 'Planner', 'Prayer', 'Books', 'Quran', 'Fantasy football'])
  for (const tile of await laptop.locator('.apps a').all()) assert.ok((await tile.boundingBox()).height < 200, 'a tile in the menu is too tall')
  await laptop.getByRole('button', { name: 'Edit', exact: true }).click(); await shot(laptop, 'menu-edit-laptop')
  const box = name => laptop.getByRole('button', { name: new RegExp(`^Reorder ${name}`) }).boundingBox()
  const a = await box('Prayer'), b = await box('Fasting')
  await laptop.mouse.move(a.x + 20, a.y + 60); await laptop.mouse.down(); await laptop.mouse.move(b.x + 20, b.y + 60, { steps: 6 })
  await settle(laptop); await shot(laptop, 'menu-sorting-laptop'); await laptop.mouse.up()
  assert.deepEqual(await tiles(laptop), ['Prayer', 'Fasting', 'Planner', 'Books', 'Quran', 'Fantasy football'])
  await go(laptop, '/prayer/makeup'); await seen(laptop, '2,272 prayers to make up')
  await laptop.getByRole('button', { name: 'I made up one: Fajr' }).click()
  await seen(laptop, '2,271 prayers to make up'); await shot(laptop, 'makeup-laptop')
  await laptop.getByRole('button', { name: /^Calculate by dates/ }).click(); await laptop.getByLabel('From', { exact: true }).fill('2019-01-01'); await settle(laptop); await shot(laptop, 'calc-laptop')
  await laptop.keyboard.press('Escape')

  // During Ramadan
  await go(laptop, '/fasting'); await seen(laptop, 'Day 13')
  await laptop.getByRole('button', { name: 'I fasted on all of them' }).click()
  await laptop.getByRole('button', { name: 'Missed' }).click()
  await seen(laptop, '22 fasts to make up')
  await go(laptop, '/fasting/history')
  for (const [d, m] of [['Wednesday 10', 'Missed'], ['Monday 15', 'Left out'], ['Thursday 4', 'Voluntary fast'], ['Tuesday 2', 'Making up a fast']]) {
    await laptop.getByRole('button', { name: new RegExp(`^${d} February`) }).click()
    await laptop.locator('.sheet').getByRole('button', { name: m }).click()
  }
  await settle(laptop); await shot(laptop, 'fasting-calendar-laptop')
  await go(laptop, '/fasting'); await settle(laptop); await shot(laptop, 'fasting-laptop')
  await go(laptop, '/settings'); await laptop.getByRole('button', { name: 'Sync now' }).click(); await laptop.getByText('Up to date').waitFor()
  const other = await device(RAMADAN, PHONE)
  await connect(other)
  await go(other, '/fasting'); await seen(other, 'Day 13'); await settle(other); await shot(other, 'fasting-during')
  await go(other, '/fasting/history'); await settle(other); await shot(other, 'fasting-calendar')
  await tap(other, /^Thursday 11 February/); await settle(other); await shot(other, 'fasting-answer'); await other.keyboard.press('Escape')
  await tap(other, /^Ramadan 2027/); await settle(other); await shot(other, 'ramadan-sheet')

  // Smallest phone, in every language, light and dark
  await Promise.all([['en-GB', 'light'], ['ru-RU', 'dark'], ['uz-UZ', 'light']].map(async ([locale, colorScheme]) => {
    const p = await device(RAMADAN, { ...PHONE, viewport: { width: 320, height: 640 }, locale, colorScheme }), code = locale.slice(0, 2)
    await go(p, '/fasting'); await p.locator('.fasts .missed').tap(); await settle(p); await shot(p, `${code}-fasting`)
    await go(p, '/fasting/history'); await settle(p); await shot(p, `${code}-fasting-calendar`)
    await p.locator('.entry').first().tap(); await sheetShots(p, `${code}-ramadan-sheet`); await p.keyboard.press('Escape')
    await go(p, '/fasting/makeup'); await settle(p); await shot(p, `${code}-fasts`)
    await p.locator('.calculate').tap(); await p.locator('input[type=date]').first().fill('2024-01-01'); await sheetShots(p, `${code}-calc-fasts`); await p.keyboard.press('Escape')
    await go(p, '/prayer/makeup'); await settle(p)
    await p.locator('.calculate').tap(); await p.locator('input[type=date]').first().fill('1990-01-01'); await sheetShots(p, `${code}-calc-prayers`)
    await p.locator('.finish button').first().tap(); await settle(p); await shot(p, `${code}-makeup`)
    await go(p, '/'); await settle(p); await shot(p, `${code}-home-three`)
  }))
})
