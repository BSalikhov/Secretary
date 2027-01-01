<script setup lang="ts">
// The rosette that opens old Quran manuscripts, with a petal for each of the 30 parts, the first at the top.
// Petals fill with turquoise as parts are read. Saffron is where the reader is now; an outline is today's amount.
import { computed, useId } from 'vue'
import { partShare } from '../lib/quran'
import { PARTS, partOf } from '../lib/quranMap'

const { at, today } = defineProps<{ at?: number; today?: { from: number; to: number } }>()
const id = useId()
const INNER = 66, OUTER = 113
const PETAL = `M-5.500-${INNER}C-9.500-${INNER + 20}-8.500-${OUTER - 15} 0-${OUTER}C8.500-${OUTER - 15} 9.500-${INNER + 20} 5.500-${INNER}Q0-${INNER - 4}-5.500-${INNER}Z`
const petals = computed(() => PARTS.map((_, i) => {
  const n = i + 1, share = partShare(n)
  return { n, turn: `rotate(${i * 12})`, share, now: at !== undefined && partOf(at) === n, aim: !!today && n >= partOf(today.from) && n <= partOf(today.to) }
}))
const partly = computed(() => petals.value.find(p => p.share > 0 && p.share < 1))
</script>

<template>
  <svg class="shamsa" viewBox="-120 -120 240 240" aria-hidden="true">
    <clipPath v-if="partly" :id="id"><circle :r="INNER + (OUTER - INNER) * Math.max(.15, partly.share)" /></clipPath>
    <g v-for="p in petals" :key="p.n" :transform="p.turn" :class="{ now: p.now, aim: p.aim }">
      <path class="petal" :d="PETAL" />
      <path v-if="p.share" class="read" :d="PETAL" :clip-path="p.share < 1 ? `url(#${id})` : undefined" />
      <circle v-if="p.now" class="bead" :cy="-(INNER - 8)" r="4.500" />
    </g>
  </svg>
</template>
