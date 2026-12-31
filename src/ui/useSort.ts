import { computed, nextTick, onBeforeUnmount, shallowRef } from 'vue'

/** How close to the top or bottom of the screen a drag scrolls the page. The bottom has the tab bar. */
const EDGE = { top: 70, bottom: 130 }

/** Sorting the first rows of a list by a handle in each. `ids` are those rows; `move` saves a new place. */
export function useSort(ids: () => string[], move: (from: number, to: number) => void) {
  const drag = shallowRef<{ from: number; to: number; dy: number; height: number }>()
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
    const start = e.clientY + scrollY
    let y = e.clientY, frame = 0

    const update = () => {
      const dy = Math.min(Math.max(y + scrollY - start, highest), lowest)
      // It passes a row once its edge crosses the row's middle, so tall and short rows both work.
      const to = rects.filter((r, n) => n !== from
        && (n < from ? row.top : row.bottom) + dy > r.top + r.height / 2).length
      drag.value = { from, to, dy, height: row.height }
    }
    const scroll = () => {
      const { dy } = drag.value!
      const by = y < EDGE.top && dy > highest ? -8 : y > innerHeight - EDGE.bottom && dy < lowest ? 8 : 0
      if (by) { scrollBy(0, by); update() }
      frame = requestAnimationFrame(scroll)
    }
    const moved = (m: PointerEvent) => { y = m.clientY; update() }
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
    const y = n === d.from ? d.dy : n > d.from && n <= d.to ? -d.height : n < d.from && n >= d.to ? d.height : 0
    // Not `transform`: the list's own animation clears that.
    return { translate: `0 ${y}px` }
  }
  return { /** The row being dragged. */ held: computed(() => drag.value?.from), grab, nudge, offset }
}
