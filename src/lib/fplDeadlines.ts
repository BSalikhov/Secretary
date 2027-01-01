import { shallowRef } from 'vue'

// Kept apart from the rest of FPL's data: reminders need them as soon as the app opens, and they are small.
const KEY = 'secretary.fplDeadlines'
/** Gameweeks still to come, and their deadlines. */
export const deadlines = shallowRef<[gw: number, at: number][]>([])
export function readDeadlines() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    deadlines.value = Array.isArray(list) ? list.filter(d => Array.isArray(d) && d.every(Number.isFinite)) as [number, number][] : []
  } catch { deadlines.value = [] }
}
export function saveDeadlines(list: [number, number][]) {
  if (JSON.stringify(list) === JSON.stringify(deadlines.value)) return
  deadlines.value = list
  try { localStorage.setItem(KEY, JSON.stringify(list)) } catch { /* They are saved with the next update. */ }
}
readDeadlines()
