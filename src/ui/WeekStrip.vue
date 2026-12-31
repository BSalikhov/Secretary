<script setup lang="ts">
import { computed } from 'vue'
import { keyOf, label, rangeOf, shift } from '../lib/dates'
import { visible } from '../lib/items'
import { all, now } from './state'

const { week, selected } = defineProps<{ week: string; selected?: string }>()
const today = computed(() => keyOf('day', now.value))
const days = computed(() => {
  const monday = keyOf('day', rangeOf('week', week)[0])
  return Array.from({ length: 7 }, (_, i) => {
    const key = shift('day', monday, i), name = label('day', key)
    const open = visible(all.value, 'day', key, now.value).filter(t => t.state === 'open').length
    return { key, open, letter: name.slice(0, 2), number: Number(key.slice(8)), label: open ? `${name}, ${open} open` : name }
  })
})
</script>

<template>
  <nav class="week" aria-label="Days of the week">
    <a v-for="d in days" :key="d.key" :href="d.key === today ? '#/today' : `#/plan/day/${d.key}`" :aria-label="d.label"
      :aria-current="d.key === today ? 'date' : undefined" :class="{ selected: d.key === selected, busy: d.open }">
      <span>{{ d.letter }}</span><b>{{ d.number }}</b>
    </a>
  </nav>
</template>
