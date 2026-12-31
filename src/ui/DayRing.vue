<script setup lang="ts">
import { computed } from 'vue'
import { markOf, PRAYERS } from '../lib/prayer'

/** A day's five prayers as five arcs, Fajr first, clockwise from the top. */
const { day } = defineProps<{ day: string }>()
const R = 17, LENGTH = 2 * Math.PI * R, GAP = 4
const marks = computed(() => PRAYERS.map(p => markOf(day, p) ?? 'none'))
</script>

<template>
  <svg class="ring" viewBox="0 0 40 40" aria-hidden="true">
    <circle v-for="(m, i) in marks" :key="i" :class="m" cx="20" cy="20" :r="R"
      :stroke-dasharray="`${LENGTH / 5 - GAP} ${LENGTH}`" :transform="`rotate(${-90 + i * 72 + GAP / 2 / R * 57.3} 20 20)`" />
  </svg>
</template>
