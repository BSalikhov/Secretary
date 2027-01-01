import { afterEach } from 'vitest'

if (!('document' in globalThis)) {
  const m = new Map<string, string>()
  Object.defineProperty(globalThis, 'localStorage', { value: {
    getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k), clear: () => m.clear(),
  } })
} else {
  const { cleanup, configure } = await import('@testing-library/vue')
  // For slow machines. A page that is there is still found at once.
  configure({ asyncUtilTimeout: 10_000 })
  afterEach(cleanup)
}
