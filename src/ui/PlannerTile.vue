<script setup lang="ts">
import { computed } from 'vue'
import { keyOf } from '../lib/dates'
import { t } from '../lib/i18n'
import { average, visible } from '../lib/items'
import Dial from './Dial.vue'
import { all, now } from './state'

const today = computed(() => visible(all.value, 'day', keyOf('day', now.value), now.value).filter(i => i.state === 'open' || i.state === 'done'))
const open = computed(() => today.value.filter(i => i.state === 'open'))
const status = computed(() => {
  if (!today.value.length) return t.value.nothingToday
  if (!open.value.length) return t.value.allDoneToday
  return t.value.openToday(open.value.length, average(all.value, today.value))
})
</script>

<template>
  <Dial bare />
  <div>
    <h2>{{ t.planner }}</h2>
    <p>{{ status }}</p>
    <p v-if="open.length" class="next">{{ open.slice(0, 3).map(i => i.title).join(', ') }}</p>
  </div>
</template>
