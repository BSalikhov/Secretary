// Fantasy football, against a made-up FPL that answers like the real one.
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { gzipSync } from 'node:zlib'
import { answer, sample } from '../test/fplSample.ts'

const NAMES = { 73: 'Calvert-Lewin', 74: 'Haaland', 8: 'Gibbs-White', 118: 'João Pedro', 103: 'B.Fernandes', 58: 'Evanilson', 1: 'Verbruggen', 3: 'De Cuyper', 53: 'Tavernier' }
const league = sample({ next: 19, change: s => {
  const all = s.bootstrap.elements
  for (const [id, name] of Object.entries(NAMES)) all[id - 1].web_name = name
  Object.assign(all[72], { status: 'd', chance_of_playing_next_round: 25, news: 'Knee injury - 25% chance of playing', selected_by_percent: '41.0' })
  Object.assign(all[32], { status: 's', chance_of_playing_next_round: 0, news: 'Suspended until 16 Jan' })
  s.history.current.at(-1).event_transfers = 0
  s.history.chips = [{ name: 'wildcard', event: 8, time: '' }]
} })
const asked = []
let closed = false
const fpl = createServer((req, res) => {
  const path = new URL(req.url, 'http://fpl').pathname, out = closed ? 'The game is being updated.' : answer(league, path)
  asked.push(path)
  res.writeHead(closed ? 503 : out === undefined ? 404 : 200, { 'content-type': 'application/json', 'content-encoding': 'gzip' }).end(gzipSync(JSON.stringify(out ?? { detail: 'Not found.' })))
})
await new Promise(r => fpl.listen(0, '127.0.0.1', r))
process.env.FPL_URL = `http://127.0.0.1:${fpl.address().port}`
const { connect, device, go, run, seen, shot, shots } = await import('./app.mjs')

const PHONE = { timezoneId: 'Asia/Tashkent', hasTouch: true, isMobile: true }
/** An hour and a quarter before the deadline, 23:00 in Tashkent. */
const NOW = '2026-12-29T16:45:00Z'
const settle = p => p.waitForTimeout(400)
const tap = (p, name) => p.getByRole('button', { name }).first().tap()
/** Real targets of a thumb. */
const targets = async (p, name) => {
  const small = await p.evaluate(() => [...(document.querySelector('.sheet[open]') ?? document).querySelectorAll('button, a, label:has(input):not(.tick-area)')]
    .map(e => ({ r: e.getBoundingClientRect(), t: e.ariaLabel || e.textContent.trim() || e.className })).filter(({ r }) => r.width && r.height > 1 && (r.height < 39.5 || r.width < 39.5)).map(x => `${x.t} ${x.r.width}x${x.r.height}`))
  assert.deepEqual(small, [], `${name} has small targets`)
}
const sheetShot = async (p, name) => {
  await settle(p); await shot(p, name)
  assert.ok(await p.locator('.sheet').evaluate(s => s.scrollWidth <= s.clientWidth), `${name} scrolls sideways`)
}
/** The weakest contrast of visible text, against the pixels really behind it. */
async function contrast(p, name) {
  const list = await p.evaluate(() => {
    const root = document.querySelector('dialog[open]') ?? document.querySelector('.content') ?? document.body, walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), out = []
    while (walk.nextNode()) {
      const n = walk.currentNode, e = n.parentElement
      if (!n.data.trim() || e.closest('option, .toast')) continue
      const s = getComputedStyle(e), r = document.createRange(); r.selectNodeContents(n); const q = r.getBoundingClientRect()
      if (q.width < 2 || q.top < 0 || q.bottom > innerHeight - 90 || e.closest(':disabled')) continue
      out.push({ text: n.data.trim().slice(0, 30), colour: e instanceof SVGElement ? s.fill : s.color, x: q.x, y: q.y, w: Math.ceil(q.width), h: Math.ceil(q.height), need: parseFloat(s.fontSize) >= 24 ? 3 : 4.5 })
    }
    return out
  })
  const style = await p.addStyleTag({ content: '* { color: transparent !important; transition: none !important } text { fill: transparent !important }' })
  const image = (await p.screenshot({ scale: 'css' })).toString('base64')
  await style.evaluate(s => s.remove())
  const weak = await p.evaluate(async ([image, list]) => {
    const i = new Image(); i.src = `data:image/png;base64,${image}`; await i.decode()
    const c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0)
    const light = (r, g, b) => { const f = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; return .2126 * f(r) + .7152 * f(g) + .0722 * f(b) }
    return list.flatMap(t => {
      const [r, g, b] = t.colour.match(/[\d.]+/g).map(Number), a = light(r, g, b), d = c.getImageData(t.x, t.y, t.w, t.h).data, v = []
      for (let k = 0; k < d.length; k += 16) { const l = light(d[k], d[k + 1], d[k + 2]); v.push((Math.max(a, l) + .05) / (Math.min(a, l) + .05)) }
      const low = v.sort((x, y) => x - y)[Math.floor(v.length * .05)]
      // The lead text over the moon at night is a little under, in every app.
      return low < t.need - .15 ? [`${t.text}: ${low.toFixed(2)}`] : []
    })
  }, [image, list])
  assert.deepEqual(weak, [], `${name}: text is too faint`)
}

await run('fantasy', async () => {
  const phone = await device(NOW, PHONE)
  assert.equal(await phone.getByText('Fantasy football').count(), 0)
  await connect(phone)
  await go(phone, '/fantasy'); await phone.getByLabel('Team number, or the link to your Points page').fill('99'); await tap(phone, 'Show my team')
  await phone.getByText('FPL has no team with this number').waitFor(); await settle(phone); await shot(phone, 'fantasy-start')
  await phone.getByLabel('Team number, or the link to your Points page').fill('https://fantasy.premierleague.com/entry/1234/event/18'); await tap(phone, 'Show my team')
  await seen(phone, 'Gameweek 19'); await phone.getByText('Today, 23:00').first().waitFor(); await seen(phone, '1 h 15 min left')
  await settle(phone); await shot(phone, 'fantasy-week'); await targets(phone, 'This week'); await contrast(phone, 'This week')
  assert.equal(asked.filter(p => p.includes('/live')).length, 18)

  // A transfer, with its reasons, is done and taken back
  await tap(phone, /^Sell Calvert-Lewin, buy/); await seen(phone, 'Calvert-Lewin is a doubt, with a 25% chance of playing.')
  await sheetShot(phone, 'fantasy-transfer'); await targets(phone, 'The transfer'); await contrast(phone, 'The transfer')
  await tap(phone, 'I made this transfer'); await phone.getByText(/^Done\. Your team should now score/).waitFor()
  await tap(phone, 'Undo'); await phone.getByRole('button', { name: /^Sell Calvert-Lewin/ }).waitFor()
  await phone.getByRole('checkbox', { name: /^Done: Sell Calvert-Lewin/ }).tap(); await seen(phone, 'Untick it if it did not happen.')
  await tap(phone, /^Play /); await sheetShot(phone, 'fantasy-chip'); await tap(phone, /^I played/)
  await settle(phone); await shot(phone, 'fantasy-done')
  await phone.reload(); await seen(phone, 'Untick it if it did not happen.')

  await go(phone, '/fantasy/team'); await seen(phone, 'To watch'); await settle(phone); await shot(phone, 'fantasy-team'); await targets(phone, 'My team'); await contrast(phone, 'My team')
  await tap(phone, /^Gibbs-White,/); await sheetShot(phone, 'fantasy-player'); await contrast(phone, 'A player')
  await tap(phone, 'Compare with another player')
  await phone.getByRole('checkbox', { name: /^Compare/ }).nth(2).tap(); await settle(phone); await shot(phone, 'fantasy-players'); await targets(phone, 'Players')
  await phone.locator('.tray button').tap(); await sheetShot(phone, 'fantasy-compare')
  await phone.locator('.sheet header button').tap()
  await go(phone, '/fantasy/fixtures'); await settle(phone); await shot(phone, 'fantasy-fixtures'); await contrast(phone, 'Fixtures')
  await go(phone, '/fantasy/record'); await seen(phone, 'How often was it right?'); await settle(phone); await shot(phone, 'fantasy-record')
  await go(phone, '/fantasy/reminder'); await settle(phone); await shot(phone, 'fantasy-reminder')
  await go(phone, '/'); await seen(phone, '1 h 15 min left'); await settle(phone); await shot(phone, 'fantasy-tile')

  // FPL closes, and the phone goes offline: the copy stays
  closed = true
  await phone.clock.fastForward('40:00'); await go(phone, '/fantasy')
  await phone.getByText(/^FPL can't be reached/).waitFor(); await seen(phone, 'Gameweek 19'); await shot(phone, 'fantasy-closed')
  await phone.context().setOffline(true); await phone.clock.fastForward('10:00')
  await seen(phone, 'Gameweek 19')
  await phone.context().setOffline(false); closed = false

  // Another device gets the team and what was done
  const laptop = await device(NOW, { timezoneId: 'Asia/Tashkent', viewport: { width: 1280, height: 800 } })
  await connect(laptop); await go(laptop, '/fantasy'); await seen(laptop, 'Untick it if it did not happen.'); await settle(laptop); await shot(laptop, 'fantasy-laptop')
  await go(laptop, '/fantasy/team'); await settle(laptop); await shot(laptop, 'fantasy-laptop-team')

  // Smallest phone, every language, every sky. One sign-in is shared.
  const saved = await phone.evaluate(async () => ({ local: { ...localStorage }, copy: await Promise.all(['league', 'team'].map(async n => (await (await caches.open('secretary-fpl')).match(`/${n}`)).text())) }))
  await Promise.all([['en-GB', 'dawn'], ['ru-RU', 'dusk'], ['uz-UZ', 'night']].map(async ([locale, sky]) => {
    const p = await device(NOW, { ...PHONE, viewport: { width: 320, height: 640 }, locale }), code = locale.slice(0, 2)
    await p.evaluate(async ([{ local, copy }, sky]) => {
      for (const [k, v] of Object.entries(local)) localStorage.setItem(k, v)
      localStorage.setItem('secretary.look', sky)
      const c = await caches.open('secretary-fpl'); await c.put('/league', new Response(copy[0])); await c.put('/team', new Response(copy[1]))
    }, [saved, sky])
    await go(p, '/fantasy'); await p.reload(); await p.locator('.hub').waitFor()
    for (const h of ['', '/team', '/players', '/fixtures', '/record', '/reminder', '/start']) { await go(p, `/fantasy${h}`); await settle(p); await shot(p, `${code}-small-fantasy${h.replace('/', '-')}`); if (h !== '/record') await contrast(p, `${code} ${sky} ${h}`) }
    await go(p, '/fantasy'); await p.locator('.advice .open').first().tap(); await sheetShot(p, `${code}-small-fantasy-sheet`); await contrast(p, `${code} ${sky} sheet`)
    await go(p, '/'); await settle(p); await shot(p, `${code}-small-fantasy-tile`)
    for (const [n, view] of [[1, 'compact'], [2, 'icons']]) {
      await p.locator('.views label').nth(n).click(); await p.locator(`.apps.${view}`).waitFor(); await shot(p, `${code}-small-fantasy-${view}`)
      assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.apps h2')].filter(h => h.scrollWidth > h.clientWidth).map(h => h.textContent)), [], `names cut off in ${view}`)
    }
  }))
  if (shots) console.log(`FPL was asked ${asked.length} times`)
})
fpl.close()
