// @vitest-environment happy-dom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import worker, { type Env } from '../worker/index'
import { account, changePassword, invite, join, loadAccount, people, readInvite, removePerson, signIn, signOut, unsaved } from '../src/lib/account'
import { setLanguage } from '../src/lib/i18n'
import { getState, put, restore } from '../src/lib/store'
import { connect, forget, syncNow, syncStatus } from '../src/lib/sync'
import { d1 } from './d1'

const KEY = 'the-server-key-123'
let env: Env, online: boolean
const titles = () => Object.values(getState().records).filter(r => !r.deleted).map(r => r.title)
beforeEach(() => {
  forget(); restore([]); localStorage.clear(); setLanguage('en'); online = true
  env = { DB: d1(), SYNC_KEY: KEY }
  vi.stubGlobal('fetch', (p: string, init: RequestInit) => online ? worker.fetch(new Request('https://x' + p, init), env) : Promise.reject(new TypeError('offline')))
})
afterEach(() => { forget(); vi.unstubAllGlobals() })
/** Invites someone as the owner, then leaves the device empty. */
async function invited(user?: string) {
  await connect(KEY)
  const code = await invite(user)
  await signOut()
  return code
}

test('joining with an invitation signs in and keeps what is on the device', async () => {
  const code = await invited()
  put({ id: 'a', title: 'Written before' })
  expect(await readInvite(code)).toBe('')
  await join(code, 'Mum', 'long password')
  expect(account.value).toMatchObject({ name: 'Mum', role: 'member' })
  expect(syncStatus.value.on).toBe(true)
  await signOut()
  expect(titles()).toEqual([])
  await signIn('mum', 'long password')
  expect(titles()).toEqual(['Written before'])
})
test('the password never leaves the device', async () => {
  const code = await invited(), sent: string[] = []
  const real = fetch
  vi.stubGlobal('fetch', (p: string, init: RequestInit) => { sent.push(String(init.body)); return real(p, init) })
  await join(code, 'Mum', 'long password')
  await signOut(); await signIn('Mum', 'long password')
  expect(sent.join()).not.toContain('long password')
})
test('signing out removes everything of that person, so the next one starts clean', async () => {
  const code = await invited()
  await join(code, 'Mum', 'long password')
  put({ id: 'p', title: 'Private' })
  localStorage.setItem('secretary.lastBackup', '5')
  await signOut()
  expect(getState()).toEqual({ records: {}, dirty: [] })
  expect(JSON.stringify({ ...localStorage })).not.toContain('Private')
  expect(localStorage.getItem('secretary.lastBackup')).toBeNull()
  expect(account.value).toBeUndefined()
  expect(syncStatus.value.on).toBe(false)
  await signIn('Mum', 'long password')
  expect(titles()).toEqual(['Private'])
})
test('without a connection, signing out is refused while something is unsaved, unless insisted', async () => {
  await join(await invited(), 'Mum', 'long password')
  online = false
  put({ id: 'p', title: 'Only here' })
  expect(await signOut()).toBe(false)
  expect(unsaved()).toBe(1)
  expect(titles()).toEqual(['Only here'])
  expect(await signOut(true)).toBe(true)
  expect(titles()).toEqual([])
})
test('problems are said in words', async () => {
  const code = await invited()
  await expect(signIn('Mum', 'whatever1')).rejects.toThrow('Wrong name or password')
  await join(code, 'Mum', 'long password'); await signOut()
  await expect(join(code, 'Dad', 'long password')).rejects.toThrow('invitation')
  const next = await invited()
  await expect(join(next, 'MUM', 'long password')).rejects.toThrow('taken')
  for (let i = 0; i < 5; i++) await signIn('Mum', 'wrong one').catch(() => {})
  await expect(signIn('Mum', 'long password')).rejects.toThrow('1 min')
  online = false
  await expect(signIn('Mum', 'long password')).rejects.toThrow('No connection')
})
test('a session ended elsewhere keeps the data here and asks to sign in again', async () => {
  await join(await invited(), 'Mum', 'long password')
  put({ id: 'p', title: 'Still here' }); await syncNow()
  await env.DB.prepare(`DELETE FROM sessions`).all()
  put({ id: 'q', title: 'New' }); await syncNow()
  expect(syncStatus.value.error?.message).toContain('Sign in again')
  expect(titles()).toEqual(['Still here', 'New'])
  await signIn('Mum', 'long password')
  expect(syncStatus.value.error).toBeUndefined()
  expect(unsaved()).toBe(0)
})
test('another person can\'t sign in over data that is still here', async () => {
  await join(await invited(), 'Mum', 'long password')
  const dad = await (async () => { await signOut(); return invited() })()
  await signIn('Mum', 'long password'); put({ id: 'p', title: 'Mum\'s' }); await syncNow()
  await env.DB.prepare(`DELETE FROM sessions`).all()
  await expect(join(dad, 'Dad', 'long password')).rejects.toThrow('another person')
  expect(titles()).toEqual(['Mum\'s'])
})
test('a device connected with the server key belongs to the owner, who sets a name and password', async () => {
  await connect(KEY)
  put({ id: 'm', title: 'Mine' }); await syncNow()
  await loadAccount()
  expect(account.value).toEqual({ id: 'owner', name: '', role: 'owner' })
  await changePassword('', 'my password', 'Me')
  expect(account.value!.name).toBe('Me')
  expect(JSON.stringify({ ...localStorage })).not.toContain(KEY)
  await signOut(); await signIn('me', 'my password')
  expect(titles()).toEqual(['Mine'])
})
test('changing the password checks the current one', async () => {
  await join(await invited(), 'Mum', 'long password')
  await expect(changePassword('not it', 'new password')).rejects.toThrow('current password')
  await changePassword('long password', 'new password')
  await syncNow()
  expect(syncStatus.value.error).toBeUndefined()
  await signOut()
  await signIn('Mum', 'new password')
})
test('the owner sees, resets and removes people', async () => {
  await join(await invited(), 'Mum', 'long password'); await signOut()
  await connect(KEY); await loadAccount()
  expect(people.value.map(p => p.name)).toEqual(['Mum'])
  const reset = await invite(people.value[0]!.id)
  expect(await readInvite(reset)).toBe('Mum')
  await removePerson(people.value[0]!.id)
  expect(people.value).toEqual([])
})
