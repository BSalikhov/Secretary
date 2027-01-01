import { shallowRef } from 'vue'
import { AppError } from './i18n'
import { resetFpl } from './fpl'
import { loginOf } from './login'
import { clearDevice, getState } from './store'
import { account, api, forget, renew, setAccount, start, syncNow, syncStatus, type Account } from './sync'

export { account } from './sync'
export const MIN_PASSWORD = 8
/** Everyone but the owner. Only the owner gets this list. */
export const people = shallowRef<{ id: string; name: string }[]>([])

/** What is kept on a device for one person, besides their data. Language stays: it belongs to the device. */
const PERSONAL = ['secretary.lastBackup', 'secretary.reminders', 'secretary.reminderTopics', 'secretary.remindersHint', 'secretary.quran']

/**
 * What the server checks instead of the password. Made slowly, so that guessing from a stolen database is slow too.
 * It is made here because the free server has no time for it, and so that the password never leaves the device.
 */
async function proof(name: string, password: string): Promise<string> {
  const bytes = (s: string) => new TextEncoder().encode(s)
  const key = await crypto.subtle.importKey('raw', bytes(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes(`secretary:${loginOf(name)}`), iterations: 600_000 }, key, 256)
  return btoa(String.fromCharCode(...new Uint8Array(bits))).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}

/** Changes that are only on this device. */
export const unsaved = () => getState().dirty.length

async function enter({ token, user }: { token: string; user: Account }) {
  // The session that was just made is not needed.
  if (account.value && account.value.id !== user.id) {
    await api('/api/auth/logout', {}, token).catch(() => {})
    throw new AppError('otherPerson')
  }
  await start(token, user)
}
export async function signIn(name: string, password: string) {
  await enter(await api('/api/auth/login', { name, verifier: await proof(name, password) }, '', { 401: 'wrongLogin', 429: 'tooMany' }))
}

const INVITE = { 410: 'badInvite', 409: 'nameTaken' } as const
/** The name of the person whose password the invitation resets. Empty if it is for someone new. */
export const readInvite = async (invite: string): Promise<string> => (await api('/api/auth/invite', { invite }, '', INVITE)).name
export async function join(invite: string, name: string, password: string) {
  if (account.value && loginOf(account.value.name) !== loginOf(name)) throw new AppError('otherPerson')
  await enter(await api('/api/auth/join', { invite, name: name.trim(), verifier: await proof(name, password) }, '', INVITE))
}

/** Leaves this device empty. Returns false, and changes nothing, if something is not on the server yet. */
export async function signOut(anyway = false): Promise<boolean> {
  if (!anyway) {
    await syncNow()
    if (unsaved() || syncStatus.value.error) return false
  }
  await api('/api/auth/logout', {}).catch(() => {})
  forget()
  clearDevice()
  PERSONAL.forEach(k => localStorage.removeItem(k))
  await resetFpl()
  people.value = []
  return true
}

/** Learns who this device belongs to, and for the owner, who else there is. */
export async function loadAccount() {
  const out = await api('/api/account')
  setAccount(out.user)
  people.value = out.people ?? []
}
/** `name` is for the owner, who starts without one. */
export async function changePassword(current: string, password: string, name = account.value!.name) {
  const out = await api('/api/account/password', { name, current: current ? await proof(name, current) : undefined, verifier: await proof(name, password) },
    undefined, { 401: 'wrongCurrent', 409: 'nameTaken' })
  renew(out.token, out.user)
}
/** A code for someone new, or for a person who forgot their password. */
export const invite = async (user?: string): Promise<string> => (await api('/api/people/invite', { user })).invite
export async function removePerson(user: string) {
  await api('/api/people/remove', { user })
  await loadAccount()
}
