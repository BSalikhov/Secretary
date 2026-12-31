import { ref } from 'vue'

const TRIGGER = 90

/** Sideways touch swipes on a row. `dx` is how far it is dragged now. A side without an action stays put. */
export function useSwipe(on: Record<'left' | 'right', () => (() => void) | false>) {
  const dx = ref(0)
  let start: { x: number; y: number } | undefined
  let swiped = false
  const down = (e: PointerEvent) => {
    swiped = false
    start = e.pointerType === 'touch' ? { x: e.clientX, y: e.clientY } : undefined
  }
  const moved = (e: PointerEvent) => {
    if (!start) return
    const x = e.clientX - start.x
    if (!dx.value && (Math.abs(x) < 12 || Math.abs(x) < Math.abs(e.clientY - start.y))) return
    swiped = true
    dx.value = (x > 0 ? on.right() : on.left()) ? x : 0
  }
  const cancel = () => { start = undefined; dx.value = 0 }
  const up = () => {
    const x = dx.value
    cancel()
    const action = x > TRIGGER ? on.right() : x < -TRIGGER && on.left()
    if (action) action()
  }
  // The browser sends a click after a swipe; it must not open or tick the row.
  const click = (e: Event) => {
    if (swiped) { e.preventDefault(); e.stopPropagation() }
    swiped = false
  }
  return { dx, handlers: { pointerdown: down, pointermove: moved, pointerup: up, pointercancel: cancel }, click }
}
