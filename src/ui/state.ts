import { computed, shallowRef, watchEffect } from 'vue'
import { language } from '../lib/i18n'
import { items } from '../lib/items'
import { darkDevice, look, phaseOf } from '../lib/scene'
import { records, undoPoint } from '../lib/store'

/** The current time. Refreshed each minute, and when the app comes back to the front. */
export const now = shallowRef(new Date())
/** All plans and goals that are not deleted. */
export const all = computed(() => items(records.value))
export const phase = computed(() => look.value !== 'auto' ? look.value : darkDevice.value ? 'night' : phaseOf(now.value))
export const toast = shallowRef<{ text: string; undo?: () => void }>()
let timer: ReturnType<typeof setTimeout> | undefined
export function showToast(text: string, undo?: () => void) {
  clearTimeout(timer)
  toast.value = { text, undo }
  timer = setTimeout(() => { toast.value = undefined }, 7000)
}
/** Does something to one item, and offers to undo it. */
export function withUndo(id: string, text: string, f: () => void) {
  const undo = undoPoint([id])
  f()
  showToast(text, undo)
}

/** The address after #, split: "#/plan/week/2026-W53" is ['plan', 'week', '2026-W53']. */
export const route = shallowRef<string[]>([])
/** The sheet behind +, in the planner and in books. */
export const quickAddOpen = shallowRef(false)

const typing = (el: EventTarget | null) => el instanceof HTMLElement && !!el.closest('input, textarea, select, dialog')

export function startApp() {
  const readRoute = () => { route.value = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean) }
  const tick = () => { now.value = new Date() }
  readRoute()
  watchEffect(() => { document.documentElement.lang = language.value }, { flush: 'sync' })
  watchEffect(() => { document.documentElement.dataset.phase = phase.value }, { flush: 'sync' })
  addEventListener('hashchange', () => { readRoute(); scrollTo(0, 0) })
  setInterval(tick, 60_000)
  document.addEventListener('visibilitychange', tick)
  addEventListener('keydown', (e) => {
    if (e.key !== 'n' || e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return
    // Its button is on screen only inside the planner and books.
    if (!document.querySelector('.new')) return
    e.preventDefault()
    quickAddOpen.value = true
  })
}
