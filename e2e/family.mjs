// Accounts: the owner sets up, invites a person, and each sees only their own data.
import assert from 'node:assert/strict'
import { add, connect, device, go, run, seen, shot } from './app.mjs'

const NOW = '2027-01-01T08:00:00Z', PASS = 'long password'
const PHONE = { hasTouch: true, isMobile: true }
const tap = (p, name) => p.getByRole('button', { name, exact: true }).tap()

await run('family', async () => {
  const mine = await device(NOW, PHONE)
  await shot(mine, 'family-home-out')
  await go(mine, '/account'); await shot(mine, 'family-sign-in')
  await go(mine, '/today'); await add(mine, 'Add a task for today', 'My own task')
  await connect(mine)
  await go(mine, '/account'); await shot(mine, 'family-choose')
  await mine.getByLabel('Name').fill('Bob'); await mine.getByLabel('New password').fill(PASS); await tap(mine, 'Save')
  await seen(mine, 'Signed in as Bob')
  await tap(mine, 'Invite someone')
  const link = await mine.getByLabel('Link', { exact: true }).inputValue()
  await mine.waitForTimeout(300); await shot(mine, 'family-invite')
  await tap(mine, 'Close')

  // The invited person, on their own phone
  const hers = await device(NOW, PHONE)
  await hers.goto(link)
  await hers.getByLabel('Name').waitFor(); await shot(hers, 'family-join')
  await hers.getByLabel('Name').fill('Mum'); await hers.getByLabel('Password', { exact: true }).fill(PASS); await tap(hers, 'Create account')
  await seen(hers, 'Signed in as Mum')
  await shot(hers, 'family-member')
  await go(hers, '/today'); await hers.getByRole('heading', { name: 'Friday 1 January' }).waitFor()
  assert.equal(await hers.getByText('My own task').count(), 0)
  await add(hers, 'Add a task for today', 'Her secret task')
  await hers.waitForFunction(() => JSON.parse(localStorage['secretary.data']).dirty.length === 0)

  await mine.reload(); await seen(mine, 'Mum'); await shot(mine, 'family-owner')
  await go(mine, '/today'); await seen(mine, 'My own task')
  assert.equal(await mine.getByText('Her secret task').count(), 0)

  // The same phone for two people: one signs out, the other signs in
  await go(mine, '/account'); await tap(mine, 'Sign out'); await mine.waitForTimeout(300); await shot(mine, 'family-sign-out')
  await tap(mine, 'Sign out now')
  await mine.getByLabel('Name').fill('mum'); await mine.getByLabel('Password', { exact: true }).fill(PASS); await tap(mine, 'Sign in')
  await seen(mine, 'Signed in as Mum')
  assert.equal(await mine.getByRole('heading', { name: 'Family' }).count(), 0)
  await go(mine, '/today'); await seen(mine, 'Her secret task')
  assert.equal(await mine.getByText('My own task').count(), 0)
  await go(mine, '/'); await shot(mine, 'family-home-in')

  // Every language fits the smallest phone
  for (const locale of ['en-GB', 'ru-RU', 'uz-UZ']) {
    const p = await device(NOW, { ...PHONE, viewport: { width: 320, height: 640 }, locale }), code = locale.slice(0, 2)
    for (const h of ['/', '/account', '/join/nonsense']) { await go(p, h); await p.waitForTimeout(300); await shot(p, `${code}-family${h.replaceAll('/', '-')}`) }
    await go(p, '/account')
    await p.locator('.connect input').fill('e2e-key'); await p.locator('.connect button').tap()
    await p.locator('.people li').waitFor(); await shot(p, `${code}-family-owner`)
    await p.locator('.invite').tap(); await p.locator('.link').waitFor(); await p.waitForTimeout(300); await shot(p, `${code}-family-invite`)
  }
})
