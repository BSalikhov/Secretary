// Starts the real worker with an empty database, and opens the built app in Chromium.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const { chromium } = createRequire(import.meta.url)('playwright')

const PORT = Number(process.env.PORT ?? 8799), url = `http://localhost:${PORT}/`
export const shots = process.env.SHOTS
const server = spawn('npx', ['wrangler', 'dev', '--port', PORT, '--inspector-port', PORT + 1000, '--persist-to', mkdtempSync(join(tmpdir(), 'secretary-')), '--var', 'SYNC_KEY:e2e-key', ...process.env.FPL_URL ? ['--var', `FPL_URL:${process.env.FPL_URL}`] : []],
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

// The full browser: the lighter headless one refuses notifications.
const browser = await chromium.launch({ channel: 'chromium' })
const errors = []
export async function device(date, { init, ...opts } = {}) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, ...opts })
  const page = await context.newPage()
  await page.clock.install({ time: new Date(date) })
  page.setDefaultTimeout(8000)
  page.on('pageerror', e => errors.push(e.message))
  if (init) await page.addInitScript(init)
  await page.goto(url)
  return page
}
export const go = (p, hash) => p.evaluate(h => { location.hash = h }, hash)
export const shot = async (p, name, fullPage = true) => {
  const wide = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth)
  assert.ok(wide <= 0, `${name} scrolls sideways by ${wide}px`)
  if (shots) await p.screenshot({ path: join(shots, `${name}.png`), fullPage })
}
export const add = async (p, label, text, area) => {
  const form = p.locator('form.add', { has: p.getByLabel(label, { exact: true }) })
  await form.getByLabel(label, { exact: true }).fill(text)
  if (area) await form.locator('select').selectOption({ label: area })
  await form.getByRole('button', { name: 'Add' }).click()
}
export const seen = (p, text) => p.getByText(text, { exact: true }).first().waitFor({ timeout: 8000 })

/** Connects a device as the owner, with the server's key. */
export async function connect(p) {
  await go(p, '/account')
  await p.getByLabel('Sync key').fill('e2e-key'); await p.getByRole('button', { name: 'Connect' }).click()
  await p.getByRole('heading', { name: 'Choose a name and password' }).waitFor()
  await go(p, '/settings')
  await p.getByText('Up to date').waitFor()
}
/** Runs a scenario, then cleans up. Fails on any error inside the page. */
export async function run(name, scenario) {
  try {
    await scenario()
    assert.deepEqual(errors, [])
    console.log(`${name} passed`)
  } catch (e) {
    console.error(name, e, errors, log.slice(-1500)); process.exitCode = 1
  } finally {
    await browser.close(); stop()
  }
}
