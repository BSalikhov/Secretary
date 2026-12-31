// @vitest-environment happy-dom
import { expect, test, vi } from 'vitest'
import { computed, watchEffect } from 'vue'
import * as store from '../src/lib/store'
import * as sync from '../src/lib/sync'

test('a Vue computed follows edits to the records', () => {
  const titles = computed(() => Object.values(store.records.value).map(r => r.title))
  expect(titles.value).toEqual([])
  store.put({ id: 'a', title: 'Read' })
  expect(titles.value).toEqual(['Read'])
})
test('another tab\'s edit shows up here', () => {
  const next = { records: { b: { id: 'b', type: 'item', updatedAt: 1, title: 'From tab 2' } }, dirty: [] }
  localStorage.setItem('secretary.data', JSON.stringify(next))
  dispatchEvent(new StorageEvent('storage', { key: 'secretary.data' }))
  expect(store.records.value.b?.title).toBe('From tab 2')
})
test('a full device is reported', () => {
  vi.stubGlobal('localStorage', { setItem() { throw new Error('QuotaExceededError') } })
  store.put({ id: 'c', title: 'x' })
  vi.unstubAllGlobals()
  expect(store.saveFailed.value).toBe(true)
  store.put({ id: 'c', title: 'y' })
  expect(store.saveFailed.value).toBe(false)
})
test('sync status is reactive', () => {
  let on: boolean | undefined
  watchEffect(() => { on = sync.syncStatus.value.on }, { flush: 'sync' })
  expect(on).toBe(false)
})
