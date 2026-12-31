<script setup lang="ts">
import { computed } from 'vue'
import { keyOf } from '../lib/dates'
import { t } from '../lib/i18n'
import { markOf, nextPrayer, PRAYERS } from '../lib/prayer'
import PrayerDial from './PrayerDial.vue'
import { now } from './state'

const today = computed(() => keyOf('day', now.value))
const prayed = computed(() => PRAYERS.filter(p => { const m = markOf(today.value, p); return m && m !== 'missed' }).length)
const next = computed(() => {
  const n = nextPrayer(now.value)
  if (!n) return ''
  const min = Math.ceil((n.start.getTime() - now.value.getTime()) / 60_000)
  return t.value.prayer.nextIn(t.value.prayer.names[n.prayer], Math.floor(min / 60), min % 60)
})
</script>

<template>
  <PrayerDial :day="today" bare />
  <div>
    <h2>{{ t.prayer.title }}</h2>
    <p v-if="next">{{ next }}</p>
    <p :class="{ next }">{{ t.prayer.ofFive(prayed) }}</p>
  </div>
</template>
