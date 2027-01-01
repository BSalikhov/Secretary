// The book tracker: one hand, one minute a day.
import assert from 'node:assert/strict'
import { connect, device, go, run, seen, shot } from './app.mjs'

const PHONE = { timezoneId: 'Asia/Tashkent', hasTouch: true, isMobile: true }
const NIGHT = '2027-01-14T17:00:00Z'
const tap = (p, name) => p.getByRole('button', { name, exact: true }).first().tap()
const settle = p => p.waitForTimeout(350)
/** A sheet has to fit: nothing sideways, and the save button in view. */
const sheetShot = async (p, name) => {
  await settle(p); await shot(p, name)
  const wide = await p.locator('.sheet').evaluate(s => s.scrollWidth - s.clientWidth)
  assert.ok(wide <= 0, `${name} scrolls sideways by ${wide}px`)
}
const addBook = async (p, title, fill = {}, button = 'Start reading') => {
  await p.locator('.new').tap()
  await p.getByLabel('Title').fill(title)
  if (fill.unit) await p.getByText(fill.unit, { exact: true }).tap()
  for (const [label, value] of Object.entries(fill.fields ?? {})) await p.getByLabel(label, { exact: true }).fill(value)
  if (fill.shot) await sheetShot(p, fill.shot)
  await tap(p, button)
}
/** Real targets of a thumb. */
const targets = async (p, name) => {
  const small = await p.evaluate(() => [...(document.querySelector('.sheet[open]') ?? document).querySelectorAll('button, a, input')]
    .map(e => ({ r: e.getBoundingClientRect(), t: e.textContent.trim() || e.ariaLabel || e.className })).filter(({ r }) => r.width && r.height > 1 && (r.height < 39.5 || r.width < 39.5)).map(x => `${x.t} ${x.r.width}x${x.r.height}`))
  assert.deepEqual(small, [], `${name} has small targets`)
}

await run('books', async () => {
  const phone = await device(NIGHT, PHONE)
  await go(phone, '/books'); await seen(phone, 'What are you reading now?'); await shot(phone, 'books-empty')
  await addBook(phone, 'Sapiens', { unit: 'Time (audio)', fields: { Hours: '15', Minutes: '15', 'Minutes you have listened to': '260' }, shot: 'books-add' })
  await seen(phone, 'Sapiens')
  await addBook(phone, 'Мастер и Маргарита', { unit: 'Percent', fields: { 'Percent you are at now': '31' } })
  await addBook(phone, 'Ötkan kunlar', { fields: { 'Number of pages': '384', 'Page you are on now': '142', Author: 'Abdulla Qodiriy' } })
  for (const t of ['Atomic Habits', 'Kecha va kunduz', 'Deep Work']) await addBook(phone, t, {}, 'Read it later')
  await go(phone, '/books'); await seen(phone, 'Not read yet today'); await settle(phone); await shot(phone, 'books-reading')
  await targets(phone, 'Reading')

  // From the menu: two taps
  await go(phone, '/'); await settle(phone); await shot(phone, 'books-tile')
  await tap(phone, 'Update page'); await tap(phone, 'Page 152')
  await seen(phone, 'Saved page 152'); await tap(phone, 'Undo'); await seen(phone, 'Page 142 of 384')
  // The exact page, with a note
  await tap(phone, 'Update page'); await targets(phone, 'The sheet')
  for (const k of '158') await tap(phone, k)
  await seen(phone, '16 pages today'); await sheetShot(phone, 'books-update')
  await tap(phone, 'Add a note'); await phone.getByLabel('What is happening there?').fill('Otabek is back in Marğilon')
  await tap(phone, 'Save page 158')
  await go(phone, '/books'); await seen(phone, 'Otabek is back in Marğilon'); await seen(phone, 'Read today: 16 pages')
  await phone.getByRole('link', { name: 'Ötkan kunlar' }).first().tap(); await tap(phone, 'Set a target')
  await phone.getByLabel('Pages a day').fill('20'); await tap(phone, 'Close')
  await tap(phone, 'Add a note'); await phone.getByLabel('Text').fill('A line worth keeping'); await sheetShot(phone, 'books-note'); await tap(phone, 'Save')
  await seen(phone, 'Read today: 16 pages, 4 to go'); await settle(phone); await shot(phone, 'books-book')
  // Everything is still there after a reload
  await phone.reload(); await seen(phone, 'A line worth keeping')
  await go(phone, '/books/all'); await settle(phone); await shot(phone, 'books-all'); await targets(phone, 'My books')
  await phone.getByRole('button', { name: /^Reorder Deep Work/ }).press('ArrowUp')
  assert.deepEqual(await phone.locator('.books').nth(1).locator('b').allTextContents(), ['Atomic Habits', 'Deep Work', 'Kecha va kunduz'])
  await go(phone, '/books/days'); await seen(phone, 'You read on 1 day this month.'); await shot(phone, 'books-days')
  const sizes = await phone.locator('.calendar .day i').evaluateAll(a => a.map(i => i.getBoundingClientRect()).map(r => Math.round(r.width) + 'x' + Math.round(r.height)))
  assert.equal(new Set(sizes).size, 1, `Days differ in size: ${[...new Set(sizes)]}`)

  // Another device gets it, and the reminder can be turned on alone
  await connect(phone)
  const laptop = await device(NIGHT, { timezoneId: 'Asia/Tashkent', viewport: { width: 1280, height: 800 } })
  await connect(laptop)
  await go(laptop, '/books'); await seen(laptop, 'Otabek is back in Marğilon'); await shot(laptop, 'books-laptop')
  await laptop.getByRole('button', { name: 'Update page' }).click(); await settle(laptop); await shot(laptop, 'books-laptop-update')
  await laptop.keyboard.type('170'); await laptop.keyboard.press('Enter')
  await seen(laptop, 'Saved page 170'); await seen(laptop, 'Your note at page 158')
  await go(laptop, '/books/reminder'); await laptop.getByLabel('Time').waitFor(); await laptop.waitForTimeout(100); await shot(laptop, 'books-reminder')
  assert.ok((await laptop.getByLabel('Time').boundingBox()).width > 80)

  // Smallest phone, in every language; short, and dark
  const data = await phone.evaluate(() => localStorage.getItem('secretary.data'))
  for (const locale of ['en-GB', 'ru-RU', 'uz-UZ']) {
    const p = await device(NIGHT, { ...PHONE, viewport: { width: 320, height: 568 }, locale, colorScheme: locale === 'en-GB' ? 'light' : 'dark' })
    const code = locale.slice(0, 2)
    await p.evaluate(d => localStorage.setItem('secretary.data', d), data); await p.reload(); await p.locator('.apps .stop').waitFor()
    await shot(p, `${code}-small-tile`)
    for (const h of ['', '/all', '/days', '/reminder']) { await go(p, `/books${h}`); await settle(p); await shot(p, `${code}-small-books${h.replace('/', '-')}`) }
    await go(p, '/books')
    await p.locator('.sky .stop').tap(); await sheetShot(p, `${code}-small-update`)
    const hidden = await p.evaluate(() => { const end = document.querySelector('.finish').getBoundingClientRect().top; return [...document.querySelectorAll('.keys button')].some(k => k.getBoundingClientRect().bottom > end + 1) })
    assert.equal(hidden, false, `${code}: keys are under the save button`)
    await p.locator('.sheet header button').tap()
    await p.locator('.new').tap(); await sheetShot(p, `${code}-small-add`)
  }
})
