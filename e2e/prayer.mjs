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

  // Reminders. The browser's own push service is out of reach here, so the subscription is made by hand, with real keys
  const reminded = await device(ONE_PM, { ...TASHKENT, permissions: ['notifications'], init: () => {
    const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
    let sub = null
    PushManager.prototype.getSubscription = async () => sub
    PushManager.prototype.subscribe = async (o) => {
      const pair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits'])
      const keys = { p256dh: b64(await crypto.subtle.exportKey('raw', pair.publicKey)), auth: b64(crypto.getRandomValues(new Uint8Array(16))) }
      return sub = { endpoint: 'https://push.invalid/1', options: { applicationServerKey: o.applicationServerKey.buffer }, toJSON: () => ({ endpoint: sub.endpoint, keys }), unsubscribe: async () => { sub = null } }
    }
  } })
  await connect(reminded)
  await go(reminded, '/prayer')
  await reminded.getByRole('link', { name: 'Turn on reminders' }).waitFor()
  await shot(reminded, 'reminders-suggest')
  await reminded.getByRole('link', { name: 'Turn on reminders' }).tap()
  await tap(reminded, 'Turn on reminders')
  await seen(reminded, 'Reminders are on for this device.')
  await shot(reminded, 'reminders-on')
  await reminded.getByLabel('In Ramadan, before Fajr').selectOption('90')
  // A push reaches the service worker and becomes a notification; the next one for the same prayer replaces it
  const cdp = await reminded.context().newCDPSession(reminded)
  const registered = new Promise(r => cdp.on('ServiceWorker.workerRegistrationUpdated', e => e.registrations[0] && r(e.registrations[0])))
  await cdp.send('ServiceWorker.enable')
  const { registrationId, scopeURL } = await registered
  const push = data => cdp.send('ServiceWorker.deliverPushMessage', { origin: new URL(scopeURL).origin, registrationId, data: JSON.stringify(data) })
  const shown = n => reminded.waitForFunction(async (title) => {
    const list = await (await navigator.serviceWorker.ready).getNotifications()
    return list.length === 1 && list[0].title === title && list[0].body
  }, n)
  await push({ title: 'Asr, 15:22', body: 'Until 17:07', tag: '2026-12-31:asr' }); await shown('Asr, 15:22')
  await push({ title: 'Asr: 30 min left', body: 'Not marked yet.', tag: '2026-12-31:asr' }); await shown('Asr: 30 min left')
  await reminded.setViewportSize({ width: 320, height: 640 })
  for (const code of ['ru', 'uz', 'en']) {
    await go(reminded, '/settings'); await reminded.locator('select.language').selectOption(code)
    await go(reminded, '/prayer/reminders'); await reminded.locator('.choices').first().waitFor(); await shot(reminded, `${code}-reminders-on`)
  }
  await tap(reminded, 'Turn off on this device')
  await reminded.getByRole('button', { name: 'Turn on reminders' }).waitFor()
  // An iPhone in Safari has no push until the app is installed
  for (const locale of ['en-GB', 'ru-RU', 'uz-UZ']) {
    const p = await device(ONE_PM, { ...TASHKENT, viewport: { width: 320, height: 640 }, locale, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari', init: () => { delete window.PushManager } })
    await go(p, '/prayer/reminders'); await p.locator('.how').waitFor(); await shot(p, `${locale.slice(0, 2)}-reminders-install`)
  }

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
