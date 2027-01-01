// @vitest-environment happy-dom
import { render, waitFor, within } from '@testing-library/vue'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import worker from '../worker/index'
import { account, invite, join, signOut, people } from '../src/lib/account'
import { getState, put } from '../src/lib/store'
import { connect, forget } from '../src/lib/sync'
import App from '../src/ui/App.vue'
import { startApp, toast } from '../src/ui/state'
import { d1 } from './d1'
import { click, reset, screen, type } from './ui'

startApp()
const KEY = 'the-server-key-123', PASS = 'long password'
let online: boolean
beforeEach(() => {
  forget(); reset(); online = true
  const env = { DB: d1(), SYNC_KEY: KEY }
  vi.stubGlobal('fetch', (p: string, init: RequestInit) => online ? worker.fetch(new Request('https://x' + p, init), env) : Promise.reject(new TypeError('offline')))
})
afterEach(() => { forget(); vi.unstubAllGlobals() })
const go = (hash: string) => { location.hash = hash; dispatchEvent(new Event('hashchange')) }
const open = (hash: string) => { go(hash); return render(App) }
const href = (name: string | RegExp) => screen.getByRole('link', { name }).getAttribute('href')
const code = async () => { await connect(KEY); const c = await invite(); await signOut(); return c }

test('the menu offers to sign in, then shows who is signed in', async () => {
  const c = await code()
  open('#/')
  expect(href('Sign in')).toBe('#/account')
  await join(c, 'Mum', PASS)
  await waitFor(() => expect(href('Account: Mum')).toBe('#/account'))
  const heading = screen.getByRole('heading', { level: 1 })
  expect(heading.textContent).toMatch(/^Good (morning|afternoon|evening), Mum$/)
  expect(heading.querySelector('b')?.textContent).toBe('Mum')
})
test('an invitation link leads to a name, a password and an own account', async () => {
  open(`#/join/${await code()}`)
  await screen.findByRole('heading', { name: 'You are invited' })
  await type('Name', 'Mum')
  await type('Password', 'short')
  await click('Create account')
  expect((await screen.findByRole('alert')).textContent).toContain('At least 8 characters')
  await type('Password', PASS)
  await click('Create account')
  await screen.findByText('Signed in as Mum')
  expect(account.value!.role).toBe('member')
  expect(screen.queryByRole('heading', { name: 'Family' })).toBeNull()
})
test('a used invitation says so', async () => {
  open('#/join/nonsense')
  expect((await screen.findByRole('alert')).textContent).toContain('Ask for a new link')
  expect(screen.queryByLabelText('Password')).toBeNull()
})
test('someone already signed in is not asked to join again', async () => {
  const c = await code(), other = await code()
  await join(c, 'Mum', PASS)
  open(`#/join/${other}`)
  await screen.findByText(/^Signed in as Mum/)
  expect(screen.queryByLabelText('Password')).toBeNull()
})
test('signs in, says what is wrong, and mentions what will be added', async () => {
  await join(await code(), 'Mum', PASS); await signOut()
  put({ id: 'x', title: 'Here', horizon: 'day', period: '2026-12-31', state: 'open', createdAt: 1 })
  open('#/account')
  screen.getByText('What is on this device will be added to your account.')
  await type('Name', 'Mum'); await type('Password', 'not this one')
  await click('Sign in')
  expect((await screen.findByRole('alert')).textContent).toContain('Wrong name or password')
  await type('Password', PASS)
  await click('Sign in')
  await screen.findByText('Signed in as Mum')
})
test('the owner sets up with the server key, then invites, resets and removes', async () => {
  const c = await code(); await join(c, 'Mum', PASS); await signOut()
  const copied: string[] = []
  vi.stubGlobal('navigator', { ...navigator, share: undefined, clipboard: { writeText: async (s: string) => { copied.push(s) } } })
  open('#/account')
  await type('Sync key', KEY); await click('Connect')
  await screen.findByRole('heading', { name: 'Choose a name and password' })
  await type('Name', 'Me'); await type('New password', PASS)
  await click('Save')
  await screen.findByText('Signed in as Me')
  const mum = () => within(screen.getByRole('listitem', { name: 'Mum' }))
  await click('Invite someone')
  await click('Copy link')
  expect(copied[0]).toMatch(/#\/join\/[\w-]{43}$/)
  await click('Close')
  mum().getByRole('button', { name: 'New password link for Mum' }).click()
  await screen.findByText(/^With this link Mum sets a new password/)
  await click('Close')
  mum().getByRole('button', { name: 'Remove Mum' }).click()
  await screen.findByText(/can't be undone/)
  await click('Remove')
  await waitFor(() => expect(people.value).toEqual([]))
  await screen.findByText('Nobody else yet.')
})
test('signing out asks first, and warns about changes that would be lost', async () => {
  await join(await code(), 'Mum', PASS)
  open('#/account')
  await click('Sign out')
  await screen.findByText(/is removed from this device/)
  await click('Cancel')
  online = false
  put({ id: 'x', title: 'Only here' })
  await click('Sign out')
  await click('Sign out now')
  await screen.findByText(/^1 change is not in your account yet/)
  expect(Object.keys(getState().records)).toContain('x')
  await click('Sign out and lose it')
  await waitFor(() => expect(account.value).toBeUndefined())
  expect(getState().records).toEqual({})
})
test('the password can be changed', async () => {
  await join(await code(), 'Mum', PASS)
  open('#/account')
  await click('Change password')
  await type('Current password', PASS); await type('New password', 'another password')
  await click('Save')
  // Passwords are stretched slowly on purpose, and slower on a busy computer.
  await waitFor(() => expect(toast.value?.text).toContain('Password changed'), { timeout: 4000 })
})
