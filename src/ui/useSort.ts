import { computed, nextTick, onBeforeUnmount, shallowRef } from 'vue'

/** How close to the top or bottom of the screen a drag scrolls the page. The bottom has the tab bar. */
const EDGE = { top: 70, bottom: 130 }

/**
 * Sorting the first rows of a list by a handle in each. `ids` are those rows; `move` saves a new place.
 * With `grid`, rows can also stand side by side, and the held one goes to the place nearest to it.
 */
export function useSort(ids: () => string[], move: (from: number, to: number) => void, grid = false) {
  const drag = shallowRef<{ from: number; to: number; dx: number; dy: number; height: number; rects: DOMRect[] }>()
  let stop = () => {}
  onBeforeUnmount(() => stop())

  function grab(e: PointerEvent, from: number) {
    if (e.button || !e.isPrimary) return
    stop()
    const started = ids().join()
    const grip = e.currentTarget as HTMLElement
    const rects = [...grip.closest('li')!.parentElement!.children].slice(0, ids().length).map(r => r.getBoundingClientRect())
    const row = rects[from]!
    const highest = rects[0]!.top - row.top, lowest = rects.at(-1)!.bottom - row.bottom
    const start = e.clientY + scrollY, left = Math.min(...rects.map(r => r.left)) - row.left, right = Math.max(...rects.map(r => r.right)) - row.right
    let x = e.clientX, y = e.clientY, frame = 0
    const middle = (r: DOMRect) => [r.left + r.width / 2, r.top + r.height / 2] as const

    const update = () => {
      const dy = Math.min(Math.max(y + scrollY - start, highest), lowest)
      const dx = grid ? Math.min(Math.max(x - e.clientX, left), right) : 0
      const away = (r: DOMRect) => Math.hypot(middle(r)[0] - middle(row)[0] - dx, middle(r)[1] - middle(row)[1] - dy)
      // It passes a row once its edge crosses the row's middle, so tall and short rows both work.
      const to = grid ? rects.reduce((best, r, n) => away(r) < away(rects[best]!) ? n : best, from) : rects.filter((r, n) => n !== from
        && (n < from ? row.top : row.bottom) + dy > r.top + r.height / 2).length
      drag.value = { from, to, dx, dy, height: row.height, rects }
    }
    const scroll = () => {
      const { dy } = drag.value!
      const by = y < EDGE.top && dy > highest ? -8 : y > innerHeight - EDGE.bottom && dy < lowest ? 8 : 0
      if (by) { scrollBy(0, by); update() }
      frame = requestAnimationFrame(scroll)
    }
    const moved = (m: PointerEvent) => { x = m.clientX; y = m.clientY; update() }
    const drop = () => {
      const { to } = drag.value!
      stop()
      // Sync may have changed the list meanwhile; then the places no longer mean the same.
      if (to !== from && ids().join() === started) move(from, to)
    }
    stop = () => {
      cancelAnimationFrame(frame)
      grip.removeEventListener('pointermove', moved)
      grip.removeEventListener('pointerup', drop)
      grip.removeEventListener('pointercancel', stop)
      drag.value = undefined
      stop = () => {}
    }
    grip.addEventListener('pointermove', moved)
    grip.addEventListener('pointerup', drop)
    grip.addEventListener('pointercancel', stop)
    // Keeps the drag going when the pointer leaves the handle.
    try { grip.setPointerCapture(e.pointerId) } catch { /* The pointer is already up. */ }
    update()
    frame = requestAnimationFrame(scroll)
  }

  async function nudge(e: KeyboardEvent, from: number, to: number) {
    const grip = e.currentTarget as HTMLElement
    if (to < 0 || to >= ids().length) return
    move(from, to)
    await nextTick()
    grip.focus() // Moving an element in the page takes its focus away.
  }

  /** Where a row is drawn during a drag: the held one follows the pointer, the others make room. */
  function offset(n: number) {
    const d = drag.value
    if (!d) return undefined
    const by = n > d.from && n <= d.to ? -1 : n < d.from && n >= d.to ? 1 : 0
    if (grid) {
      const at = d.rects[n]!, there = d.rects[n + by]!
      return { translate: n === d.from ? `${d.dx}px ${d.dy}px` : `${there.left - at.left}px ${there.top - at.top}px` }
    }
    const y = n === d.from ? d.dy : by * d.height
    // Not `transform`: the list's own animation clears that.
    return { translate: `0 ${y}px` }
  }
  return { /** The row being dragged. */ held: computed(() => drag.value?.from), grab, nudge, offset }
}
