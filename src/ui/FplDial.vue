<script setup lang="ts">
// The team seen from above, inside the time to the deadline. The ring runs from the last deadline to the next one, and the
// saffron marker is now. A dot is a player: larger with more points expected, rose with a problem, dark for the captain.
import { computed } from 'vue'
import { fpl, next, squad } from '../lib/fpl'
import { now } from './state'
import { player, pointsAt } from './useFpl'
import { levelOf } from './useLevel'

const C = 120, R = 108
const part = computed(() => {
  const g = next.value
  if (!g) return 0
  const before = fpl.value.league!.gameweeks.filter(x => x.deadline < g.deadline).at(-1)?.deadline ?? g.deadline - 7 * 864e5
  return Math.min(.999, Math.max(0, (now.value.getTime() - before) / (g.deadline - before)))
})
const at = computed(() => { const a = 2 * Math.PI * part.value; return { x: C + R * Math.sin(a), y: C - R * Math.cos(a) } })
const dots = computed(() => {
  const s = squad.value
  if (!s) return []
  const eleven = s.order.slice(0, 11)
  return [1, 2, 3, 4].flatMap((pos, row) => {
    const line = eleven.filter(id => player(id)?.pos === pos), step = line.length > 4 ? 30 : 34
    return line.map((id, k) => ({ id, x: C + (k - (line.length - 1) / 2) * step, y: 55 + row * 43, r: 5 + Math.min(8, pointsAt(id)) * .95, level: id === s.captain ? 'cap' : levelOf(id) }))
  })
})
</script>

<template>
  <svg class="plate" viewBox="0 0 240 240" aria-hidden="true">
    <clipPath id="plate"><circle :cx="C" :cy="C" r="97" /></clipPath>
    <path class="mown" clip-path="url(#plate)" d="M0 76h240v43H0zM0 162h240v43H0z" />
    <g class="chalk"><path d="M78 33v14h84V33M23 141h194" /><circle cx="120" cy="141" r="27" /></g>
    <circle class="track" :cx="C" :cy="C" :r="R" />
    <path v-if="next" class="gone" :d="`M${C} ${C - R}A${R} ${R} 0 ${part > .5 ? 1 : 0} 1 ${at.x} ${at.y}`" />
    <circle v-for="d in dots" :key="d.id" class="spot" :class="d.level" :cx="d.x" :cy="d.y" :r="d.r" />
    <circle v-if="next" class="at" :cx="at.x" :cy="at.y" r="9" />
  </svg>
</template>
