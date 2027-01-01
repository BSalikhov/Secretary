<script setup lang="ts">
// A book opened so far that its covers meet: a ring of leaves, the first page at the top. Turquoise leaves are
// read, saffron ones were read today, pale ones are left of today's target. The saffron ribbon is the place.
import { computed } from 'vue'
import { placeIn, readOn, type Book } from '../lib/books'
import { keyOf } from '../lib/dates'
import { now } from './state'

const { book, small = false } = defineProps<{ book?: Book; small?: boolean }>()
const C = 120, EDGE = 112
const inner = computed(() => small ? 50 : 72)
const gap = computed(() => small ? 12 : 7)
const angle = (part: number) => gap.value + 6 + part * (354 - 2 * gap.value)
/** A leaf bends a little, as paper does. */
function leaf(degrees: number, from: number, to: number) {
  const a = (degrees - 90) * Math.PI / 180, b = a - 0.1, n = (x: number) => x.toFixed(1)
  return `M${n(C + from * Math.cos(a))} ${n(C + from * Math.sin(a))}L${n(C + to * Math.cos(b))} ${n(C + to * Math.sin(b))}`
}
const place = computed(() => book ? placeIn(book) : 0)
const leaves = computed(() => {
  const out = { left: '', read: '', now: '', aim: '' }, count = small ? 36 : 128, total = book?.total
  const start = place.value - (book && readOn(book, keyOf('day', now.value)) || 0), aim = start + (book?.target ?? 0)
  for (let i = 0; i < count; i++) {
    const part = (i + 0.5) / count, at = part * (total ?? 0)
    const kind = !total ? 'left' : at <= start ? 'read' : at <= place.value ? 'now' : at <= aim ? 'aim' : 'left'
    out[kind] += leaf(angle(part), inner.value, EDGE - (small ? 4 : 3 + 2.5 * Math.sin(i * 1.7)))
  }
  return out
})
const covers = computed(() => leaf(gap.value - 1, inner.value - 2, EDGE + 4) + leaf(366 - gap.value, inner.value - 2, EDGE + 4))
const ribbon = computed(() => book?.total && !small ? `rotate(${(angle(Math.min(1, place.value / book.total)) - 5.7).toFixed(1)} ${C} ${C})` : undefined)
</script>

<template>
  <svg class="fan" :class="{ small }" viewBox="-4 -4 248 248" aria-hidden="true">
    <path v-for="(d, kind) in leaves" :key="kind" :class="kind" :d="d" /><path class="cover" :d="covers" />
    <path v-if="ribbon" class="ribbon" :transform="ribbon" d="M117 49V-4l3 4 3-4V49z" />
  </svg>
</template>
