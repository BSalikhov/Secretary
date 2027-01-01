<script setup lang="ts">
// Ramadan as a ring of moons, the first day at the top. Each has the phase the moon has on that day,
// and takes the colour of the day's mark. The saffron circle is today.
import { computed } from 'vue'
import { dayKey, dayNumber } from '../lib/dates'
import { fastMark, type Ramadan } from '../lib/fasting'

const { ramadan, today } = defineProps<{ ramadan: Ramadan; today: string }>()
const C = 120, R = 103, MOON = 8

/** The lit part, seen from the north. Day 1 is a thin crescent, day 15 is full. */
function lit(day: number) {
  const age = (day + 0.5) / 29.53 * 2 * Math.PI, c = Math.cos(age), waxing = age < Math.PI
  const edge = waxing === c < 0 ? 1 : 0
  return `M0-${MOON}A${MOON} ${MOON} 0 0 ${waxing ? 1 : 0} 0 ${MOON}A${Math.abs(c) * MOON} ${MOON} 0 0 ${edge} 0-${MOON}`
}
const moons = computed(() => Array.from({ length: ramadan.days }, (_, i) => {
  const key = dayKey(dayNumber(ramadan.start) + i), a = (i / ramadan.days - 0.25) * 2 * Math.PI
  return { key, d: lit(i + 1), at: `translate(${C + R * Math.cos(a)} ${C + R * Math.sin(a)})`, mark: fastMark(key) ?? (key < today ? 'past' : 'none') }
}))
</script>

<template>
  <svg class="moons" viewBox="0 0 240 240" aria-hidden="true">
    <g v-for="m in moons" :key="m.key" :class="m.mark" :transform="m.at">
      <circle :r="MOON" /><path :d="m.d" /><circle v-if="m.key === today" class="here" :r="MOON + 4" />
    </g>
  </svg>
</template>
