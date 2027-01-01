// The Quran reader: the text, the place, the two tabs, the parts, a plan, and all of it without internet.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { connect, device, go, run, seen, shot } from './app.mjs'

const PHONE = { timezoneId: 'Asia/Tashkent', hasTouch: true, isMobile: true }
const NIGHT = '2027-01-14T17:00:00Z', NOON = '2027-01-14T07:00:00Z'
const tap = (p, name, role = 'button') => p.getByRole(role, { name, exact: true }).first().tap()
const settle = p => p.waitForTimeout(350)
const small = async (p, name) => assert.deepEqual(await p.evaluate(() => [...(document.querySelector('.sheet[open]') ?? document).querySelectorAll('button:not(.mark), a, input')]
  .filter(e => !e.closest('.sources')).map(e => ({ r: e.getBoundingClientRect(), t: e.textContent.trim() || e.ariaLabel || e.className })).filter(({ r }) => r.width && r.height > 1 && (r.height < 39.5 || r.width < 39.5)).map(x => `${x.t} ${x.r.width}x${x.r.height}`)), [], `${name} has small targets`)
/** The verse starts on the first line below the bar. */
const atTop = async (p, v) => {
  const gap = await p.evaluate(n => document.querySelector(`[data-at="${n}"]`).getClientRects()[0].top - document.querySelector('.reader-bar').getBoundingClientRect().bottom, v)
  assert.ok(gap > 0 && gap < 40, `Verse ${v} is ${gap}px below the bar`)
}
const placeOf = p => p.evaluate(() => JSON.parse(localStorage.getItem('secretary.data')).records['quran:place'].at)
const screen = async (p, name) => { await settle(p); await shot(p, name, false) }

await run('quran', async () => {
  const phone = await device(NOON, PHONE)
  await go(phone, '/quran'); await seen(phone, 'Read in Arabic and Uzbek'); await screen(phone, 'quran-start'); await small(phone, 'The first page')
  await phone.getByRole('link', { name: /Al-Baqarah/ }).tap()
  await phone.getByRole('button', { name: 'Verse 286' }).waitFor()
  assert.ok(await phone.evaluate(() => document.fonts.check('30px "Amiri Quran"', 'ب')), 'The Quran font is not loaded')
  await screen(phone, 'quran-arabic'); await small(phone, 'The reader')
  // Colours of the recitation rules, and what they mean
  await phone.locator('.flow path.on').first().waitFor()
  await tap(phone, 'What the colours mean'); await screen(phone, 'quran-rules'); await small(phone, 'The rules'); await tap(phone, 'Close')
  await tap(phone, 'How the text looks'); await phone.getByLabel('Colour the recitation rules (tajweed)').tap(); await phone.locator('.flow path.on').first().waitFor({ state: 'detached' })
  await phone.getByLabel('Colour the recitation rules (tajweed)').tap(); await phone.locator('.flow path.on').first().waitFor(); await tap(phone, 'Close')
  // What is on the screen is the source, letter for letter
  const source = readFileSync('public/quran/arabic.txt', 'utf8').split('\n').filter(l => /^2\|/.test(l)).map(l => l.split('|')[2]).join(' ')
  assert.equal(await phone.evaluate(() => [...document.querySelectorAll('.opening .said, .flow .said')].map(e => e.textContent).join(' ')), source)

  // The place survives scrolling, both tabs, a new size, leaving and a reload
  await go(phone, '/quran/surah/2/142'); await phone.getByRole('button', { name: 'Verse 142' }).waitFor(); await settle(phone)
  await atTop(phone, 149)
  await tap(phone, 'Translation', 'tab'); await phone.locator('.meaning').first().waitFor(); await settle(phone)
  await atTop(phone, 149); await screen(phone, 'quran-translation'); await small(phone, 'The translation')
  await phone.evaluate(() => scrollBy(0, 3000)); await settle(phone); await phone.clock.runFor(1000)
  const at = await placeOf(phone); assert.ok(at > 151, String(at))
  await tap(phone, 'Arabic', 'tab'); await phone.locator('.flow').waitFor(); await settle(phone)
  await atTop(phone, at)
  await tap(phone, 'How the text looks'); await tap(phone, 'Larger'); await tap(phone, 'Larger'); await screen(phone, 'quran-size'); await tap(phone, 'Close'); await settle(phone)
  await atTop(phone, at); await phone.clock.runFor(1000)
  await phone.reload(); await phone.locator('.flow').waitFor(); await settle(phone)
  await atTop(phone, at)
  await go(phone, '/'); await settle(phone); await shot(phone, 'quran-tile'); await tap(phone, 'Continue')
  await phone.locator('.flow').waitFor(); await settle(phone); await atTop(phone, at)

  // Mark, save, and look at the other text
  await phone.locator(`[data-at="${at + 1}"] .sign`).tap(); await phone.locator('.sheet .other').waitFor(); await screen(phone, 'quran-verse'); await small(phone, 'The verse')
  await phone.locator('.sheet').getByRole('button', { name: 'I read up to here' }).tap(); await phone.locator('.sheet').waitFor({ state: 'detached' }); await screen(phone, 'quran-marked')
  await phone.locator(`[data-at="${at + 2}"] .sign`).tap(); await tap(phone, 'Save this verse')
  await go(phone, '/quran/saved'); await phone.locator('.quoted').waitFor(); await screen(phone, 'quran-saved')
  // A visit to another surah does not lose what was read
  await go(phone, '/quran/surah/36/20'); await phone.locator('.flow').waitFor(); await phone.clock.runFor(6000)
  await go(phone, '/quran'); await seen(phone, 'Yā-Sīn, verse 20'); await phone.getByRole('link', { name: /^Read up to: Al-Baqarah/ }).waitFor()
  await tap(phone, '30 parts', 'tab'); await settle(phone); await shot(phone, 'quran-parts')
  await go(phone, '/quran/part/30'); await phone.locator('.band').first().waitFor(); await screen(phone, 'quran-part-30')
  // A plan
  await go(phone, '/quran/plan'); await screen(phone, 'quran-plans'); await small(phone, 'The plans')
  await phone.getByRole('button', { name: /^In Ramadan/ }).tap(); await seen(phone, 'The plan starts on 8 February')
  await tap(phone, 'Change the plan'); await phone.getByRole('button', { name: /^In 30 days/ }).tap(); await seen(phone, 'Plan saved'); await screen(phone, 'quran-plan')
  await go(phone, '/quran'); await screen(phone, 'quran-home')

  // Another device continues from the same verse
  await connect(phone)
  const laptop = await device(NOON, { timezoneId: 'Asia/Tashkent', viewport: { width: 1280, height: 800 } })
  await connect(laptop)
  await go(laptop, '/quran'); await seen(laptop, 'Yā-Sīn, verse 20'); await screen(laptop, 'quran-laptop')
  await go(laptop, '/quran/surah/2/255'); await laptop.locator('.flow').waitFor(); await screen(laptop, 'quran-laptop-arabic')
  await laptop.getByRole('tab', { name: 'Translation' }).click(); await laptop.locator('.meaning').first().waitFor(); await screen(laptop, 'quran-laptop-translation')

  // Smallest phone, in every language and sky
  const data = await phone.evaluate(() => localStorage.getItem('secretary.data'))
  await Promise.all([['en-GB', 'dawn'], ['ru-RU', 'dusk'], ['uz-UZ', 'night'], ['uz-UZ', 'day']].map(async ([locale, sky]) => {
    const p = await device(NIGHT, { ...PHONE, viewport: { width: 320, height: 568 }, locale })
    const code = `${locale.slice(0, 2)}-${sky}`
    await p.evaluate(([d, s]) => { localStorage.setItem('secretary.data', d); localStorage.setItem('secretary.look', s) }, [data, sky]); await p.reload()
    await p.locator('.apps .shamsa').waitFor(); await shot(p, `${code}-quran-menu`)
    for (const h of ['', '/saved', '/plan', '/surah/1', '/surah/2/255', '/part/29']) { await go(p, `/quran${h}`); await p.waitForTimeout(500); await screen(p, `${code}-quran${h.replaceAll('/', '-')}`); await small(p, `${code} ${h}`) }
    await p.locator('.sign').first().scrollIntoViewIfNeeded(); await p.locator('.sign').nth(3).tap(); await p.locator('.sheet').waitFor(); await screen(p, `${code}-quran-verse`); await small(p, `${code} verse`)
    await p.locator('.sheet header button').tap(); await p.getByRole('tab').nth(1).tap(); await p.locator('.meaning').first().waitFor(); await screen(p, `${code}-quran-translation`)
  }))

  // Without internet: after one visit to the app, both texts are there even if they were never opened
  const away = await device(NOON, PHONE)
  await away.evaluate(() => navigator.serviceWorker.ready)
  await away.waitForFunction(async () => { for (const n of await caches.keys()) { const urls = (await (await caches.open(n)).keys()).map(r => r.url); if (urls.some(u => u.includes('arabic.txt')) && urls.some(u => u.includes('uzbek.txt')) && urls.some(u => u.includes('tajweed.txt')) && urls.some(u => u.includes('shapes.json'))) return true } return false }, null, { timeout: 20000 })
  await away.reload(); await away.context().setOffline(true); await away.reload()
  await go(away, '/quran/surah/18'); await away.getByRole('button', { name: 'Verse 110' }).waitFor(); await away.locator('.flow path.on').first().waitFor()
  await tap(away, 'Translation', 'tab'); await away.locator('.meaning').first().waitFor()
  assert.equal(await away.locator('.meaning').count(), 110)
})
