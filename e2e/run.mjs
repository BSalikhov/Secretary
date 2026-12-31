// Drives the built app in Chromium against the real worker (local, empty database).
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const { chromium } = createRequire(import.meta.url)('playwright')

const PORT = 8799, url = `http://localhost:${PORT}/`
const shots = process.env.SHOTS
const server = spawn('npx', ['wrangler', 'dev', '--port', PORT, '--persist-to', mkdtempSync(join(tmpdir(), 'secretary-')), '--var', 'SYNC_KEY:e2e-key'],
  { detached: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } })
let log = ''
server.stdout.on('data', d => log += d); server.stderr.on('data', d => log += d)
const stop = () => { try { process.kill(-server.pid) } catch {} }
process.on('exit', stop)
for (let i = 0; ; i++) {
  if (await fetch(url).then(r => r.ok, () => false)) break
  if (i > 60) { console.error(log); process.exit(1) }
  await new Promise(r => setTimeout(r, 500))
}

const browser = await chromium.launch()
const errors = []
async function device(date, opts = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, ...opts })
  const page = await context.newPage()
  await page.clock.install({ time: new Date(date) })
  page.setDefaultTimeout(8000)
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(url)
  return page
}
const go = (p, hash) => p.evaluate(h => { location.hash = h }, hash)
const shot = async (p, name) => {
  const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  assert.ok(wide <= 0, `${name} scrolls sideways by ${wide}px`)
  if (shots) await p.screenshot({ path: join(shots, `${name}.png`), fullPage: true })
}
const add = async (p, label, text, area) => {
  const form = p.locator('form.add', { has: p.getByLabel(label, { exact: true }) })
  await form.getByLabel(label, { exact: true }).fill(text)
  if (area) await form.locator('select').selectOption({ label: area })
  await form.getByRole('button', { name: 'Add' }).click()
}
const seen = (p, text) => p.getByText(text, { exact: true }).first().waitFor({ timeout: 8000 })

try {
  const phone = await device('2026-12-31T15:30:00', { hasTouch: true, isMobile: true })
  await shot(phone, 'home')
  await phone.getByRole('link', { name: /^Planner/ }).click()
  await phone.getByRole('heading', { name: 'Thursday 31 December' }).waitFor()
  await shot(phone, 'empty')
  await add(phone, 'Add a task for today', 'Write the year review')
  await phone.getByRole('checkbox', { name: 'Write the year review' }).check()
  await phone.getByRole('button', { name: 'New' }).click()
  await phone.getByLabel('What do you want to do?').fill('Call the bank')
  await phone.getByLabel('Description (optional)').fill('Ask about the card fee, the new limit and how long a transfer abroad takes')
  await phone.getByLabel('Area of life').selectOption({ label: 'Money' })
  await phone.waitForTimeout(300); await shot(phone, 'quick-add')
  await phone.getByRole('dialog').getByRole('button', { name: 'Add' }).click()
  await seen(phone, 'Added to today')
  await phone.getByRole('button', { name: 'Close' }).click()
  await shot(phone, 'today')

  // Year review
  await phone.getByText('Close 2026, open 2027').click()
  await add(phone, 'Something you did', 'Shipped two client projects', 'Work')
  await add(phone, 'Something unfinished', 'Learn backend', 'Learning')
  await phone.getByRole('button', { name: 'Carry Learn backend to 2027' }).click()
  await seen(phone, 'Carried to 2027')
  await shot(phone, 'review-1')
  await phone.getByText('Next: Areas of life').click()
  await phone.getByRole('radio', { name: 'Faith: Weak' }).check({ force: true })
  await shot(phone, 'review-2')
  await phone.getByText('Next: Questions').click()
  await phone.getByLabel('What did you learn about yourself?').fill('I finish what I write down.\nI forget the rest.')
  await shot(phone, 'review-3')
  await phone.getByText('Next: Plan 2027').click()
  await phone.getByText(/You scored Faith low/).waitFor()
  await phone.getByLabel('Your intention for 2027').fill('Fewer things, finished well')
  await add(phone, 'First step for Learn backend', 'Build a small API with Node')
  await shot(phone, 'review-4')
  await phone.getByText('Next: Summary').click()
  await phone.getByRole('button', { name: 'Finish 2026 review' }).click()
  await seen(phone, 'Open 2027')
  await shot(phone, 'review-5')

  // Plan: January holds the first step, and it serves the goal
  await go(phone, '/plan/month/2027-01')
  await seen(phone, 'For Learn backend')
  await phone.getByRole('button', { name: 'Edit Build a small API with Node' }).click()
  await phone.waitForTimeout(300); await shot(phone, 'plan-month')
  await phone.getByRole('button', { name: 'Close', exact: true }).click()
  await go(phone, '/plan/year/2027'); await seen(phone, '0 of 1 steps')
  await go(phone, '/plan/later'); await add(phone, 'Add a goal', 'Run my own business', 'Business')
  await shot(phone, 'plan-later')

  // Percentage: dragging the slider fills the ring
  await go(phone, '/today')
  await phone.getByRole('button', { name: 'Edit Call the bank' }).click()
  await phone.waitForTimeout(300)
  const bar = await phone.getByRole('slider').boundingBox()
  await phone.mouse.move(bar.x + 5, bar.y + bar.height / 2)
  await phone.mouse.down()
  await phone.mouse.move(bar.x + bar.width * 0.6, bar.y + bar.height / 2, { steps: 5 })
  await phone.mouse.up()
  await seen(phone, '60%')
  await shot(phone, 'progress-edit')
  await phone.getByRole('button', { name: 'Close', exact: true }).click()
  await seen(phone, '60% done')
  await shot(phone, 'progress-list')

  // Editing: another date, chosen in the sheet
  await add(phone, 'Add a task for today', 'Dentist')
  await phone.getByRole('button', { name: 'Edit Dentist' }).click()
  await phone.getByLabel('Date').fill('2027-01-15')
  await phone.waitForTimeout(300); await shot(phone, 'edit-date')
  await phone.getByRole('button', { name: 'Move to Friday 15 January' }).click()
  await seen(phone, 'Moved to Friday 15 January')
  await go(phone, '/plan/day/2027-01-15'); await seen(phone, 'Dentist')
  await go(phone, '/today')

  // A real touch swipe postpones a task, and does not open it
  await go(phone, '/today')
  await add(phone, 'Add a task for today', 'Swipe me')
  const row = phone.getByRole('button', { name: 'Edit Swipe me' })
  await row.scrollIntoViewIfNeeded()
  await phone.waitForTimeout(500) // the list settles
  const box = await row.boundingBox()
  const cdp = await phone.context().newCDPSession(phone)
  const touch = (type, x) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y: box.y + 20 }] })
  await touch('touchStart', 300)
  for (const x of [270, 230, 190, 150]) await touch('touchMove', x)
  if (shots) await phone.screenshot({ path: join(shots, 'swipe.png') })
  await touch('touchEnd')
  await seen(phone, 'Moved to tomorrow')
  assert.equal(await phone.getByRole('dialog').count(), 0)

  // Sorting: a real touch drag on the handle, then with the keyboard. It is kept after a reload
  const order = p => p.locator('.lists section').first().getByRole('checkbox').evaluateAll(l => l.filter(c => !c.checked).map(c => c.getAttribute('aria-label')))
  await add(phone, 'Add a task for today', 'Sort me')
  await phone.waitForTimeout(500)
  const was = await order(phone)
  assert.equal(was.at(-1), 'Sort me')
  const grip = phone.getByRole('button', { name: /^Reorder Sort me/ })
  await grip.scrollIntoViewIfNeeded()
  const g = await grip.boundingBox(), top = await phone.getByRole('button', { name: `Reorder ${was[0]}` }).boundingBox()
  assert.ok(g.width >= 40 && g.height >= 40, 'the handle is too small to touch')
  const finger = (type, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: g.x + 20, y }] })
  const from = g.y + g.height / 2, to = top.y + 5
  await finger('touchStart', from)
  for (const part of [.25, .5, .75, 1]) await finger('touchMove', from + (to - from) * part)
  await phone.waitForTimeout(250)
  // The held row is drawn where the finger took it: at the top of the list
  const heldAt = (await phone.locator('.held').boundingBox()).y, listAt = (await phone.locator('.sorting').boundingBox()).y
  assert.ok(Math.abs(heldAt - listAt) < 2, `the held row is ${heldAt - listAt}px from the top of the list`)
  if (shots) await phone.screenshot({ path: join(shots, 'sorting.png') })
  await finger('touchEnd')
  await phone.waitForTimeout(400)
  assert.deepEqual(await order(phone), ['Sort me', ...was.slice(0, -1)])
  assert.equal(await phone.getByRole('dialog').count(), 0)
  await phone.reload()
  await seen(phone, 'Sort me')
  assert.deepEqual(await order(phone), ['Sort me', ...was.slice(0, -1)])
  await grip.press('ArrowDown'); await phone.keyboard.press('ArrowUp')
  assert.deepEqual(await order(phone), ['Sort me', ...was.slice(0, -1)])
  await phone.getByRole('button', { name: 'Edit Sort me' }).click()
  await phone.getByRole('button', { name: 'Delete' }).click()

  // Backup file: save, delete something, restore
  await go(phone, '/settings')
  const [file] = await Promise.all([phone.waitForEvent('download'), phone.getByText('Save a backup').click()])
  assert.match(readFileSync(await file.path(), 'utf8'), /Learn backend/)
  await go(phone, '/today')
  await phone.getByRole('button', { name: 'Edit Call the bank' }).click()
  await phone.getByRole('button', { name: 'Delete' }).click()
  await phone.getByText('Call the bank').waitFor({ state: 'detached' })
  await go(phone, '/settings')
  await phone.locator('input[type=file]').setInputFiles(await file.path())
  await phone.getByRole('button', { name: 'Replace everything' }).click()
  await seen(phone, 'Backup restored')
  await go(phone, '/today'); await seen(phone, 'Call the bank')

  // Sync to a second device, next day: open tasks follow, the intention shows
  await go(phone, '/settings')
  await phone.getByLabel('Sync key').fill('wrong'); await phone.getByRole('button', { name: 'Connect' }).click()
  await phone.getByRole('alert').getByText('refused this sync key').waitFor()
  await phone.getByLabel('Sync key').fill('e2e-key'); await phone.getByRole('button', { name: 'Connect' }).click()
  await phone.getByText('Up to date').waitFor()
  const laptop = await device('2027-01-01T09:00:00', { viewport: { width: 1280, height: 800 }, colorScheme: 'dark' })
  await go(laptop, '/settings')
  await laptop.getByLabel('Sync key').fill('e2e-key'); await laptop.getByRole('button', { name: 'Connect' }).click()
  await laptop.getByText('Up to date').waitFor()
  await laptop.getByText('Show server backups').click()
  await laptop.getByRole('button', { name: /^Restore 20/ }).first().waitFor()
  await shot(laptop, 'settings-dark')
  await go(laptop, '/today')
  await seen(laptop, 'From yesterday'); await seen(laptop, 'Fewer things, finished well')
  assert.equal(await laptop.getByText('Write the year review').count(), 0)
  await shot(laptop, 'today-dark')
  await laptop.getByRole('link', { name: 'Home' }).click()
  await seen(laptop, 'Call the bank, Swipe me'); await shot(laptop, 'home-dark')
  await laptop.getByRole('link', { name: /^Planner/ }).click()
  await laptop.getByRole('checkbox', { name: 'Call the bank' }).check()
  await laptop.waitForFunction(() => JSON.parse(localStorage['secretary.data']).dirty.length === 0)
  await phone.getByRole('button', { name: 'Sync now' }).click()
  await phone.waitForFunction(() => Object.values(JSON.parse(localStorage['secretary.data']).records).some(r => r.title === 'Call the bank' && r.state === 'done'))

  // Offline: loads, saves, then syncs once back
  await phone.evaluate(() => navigator.serviceWorker.ready)
  await phone.reload()
  await phone.context().setOffline(true)
  await phone.reload()
  await go(phone, '/today'); await add(phone, 'Add a task for today', 'Written offline')
  await phone.reload(); await seen(phone, 'Written offline')
  await phone.context().setOffline(false)
  await phone.waitForFunction(() => JSON.parse(localStorage['secretary.data']).dirty.length === 0, null, { timeout: 15000 })
  await laptop.evaluate(() => dispatchEvent(new Event('online')))
  await seen(laptop, 'Written offline')

  // Smallest phone
  const small = await device('2026-12-31T15:30:00', { viewport: { width: 320, height: 640 } })
  for (const h of ['/', '/today', '/plan/year/2026', '/review/2026/2', '/settings']) { await go(small, h); await small.waitForTimeout(100); await shot(small, `small${h.replaceAll('/', '-')}`) }

  // Other languages, on the smallest phone: the device's language is the default, and everything fits
  for (const [locale, date, add_, edit, heading] of [
    ['ru-RU', 'Четверг, 31 декабря', 'Добавить', /^Изменить: Прочитать/, 'Настройки'],
    ['uz-UZ', '31-dekabr, payşanba', 'Qöşiş', /^Tahrirlaş: Прочитать/, 'Sozlamalar'],
  ]) {
    const p = await device('2026-12-31T15:30:00', { viewport: { width: 320, height: 640 }, locale })
    const code = locale.slice(0, 2)
    await go(p, '/today')
    await p.getByRole('heading', { name: date }).waitFor()
    assert.equal(await p.evaluate(() => document.documentElement.lang), code)
    await p.locator('form.add input').first().fill('Прочитать книгу Navoiy')
    await p.getByRole('button', { name: add_, exact: true }).click()
    await p.getByRole('button', { name: edit }).waitFor()
    for (const h of ['/', '/today', '/plan/day', '/plan/week', '/plan/month', '/plan/year/2026', '/plan/later',
      '/review/2026/1', '/review/2026/2', '/review/2026/3', '/review/2026/4', '/review/2026/5', '/settings']) {
      await go(p, h); await p.waitForTimeout(100); await shot(p, `${code}${h.replaceAll('/', '-')}`)
    }
    await p.getByRole('heading', { name: heading }).waitFor()
    await go(p, '/today')
    await p.getByRole('button', { name: edit }).click()
    await p.waitForTimeout(300); await shot(p, `${code}-edit`)
    await p.keyboard.press('Escape')
    await p.locator('.new').click()
    await p.waitForTimeout(300); await shot(p, `${code}-quick-add`)
    await p.keyboard.press('Escape')
    // Switching by hand works without a reload, and is remembered
    await go(p, '/settings')
    await p.locator('select.language').selectOption('en')
    await p.getByRole('heading', { name: 'Settings' }).waitFor()
    await p.reload()
    await p.getByRole('heading', { name: 'Settings' }).waitFor()
  }
  assert.deepEqual(errors, [])
  console.log('e2e passed')
} catch (e) {
  console.error(e, errors, log.slice(-1500)); process.exitCode = 1
} finally {
  await browser.close(); stop()
}
