<script setup lang="ts">
import { computed } from 'vue'
import { dayNumber, keyOf } from '../lib/dates'
import { askedRamadan, owedFasts } from '../lib/fasting'
import { t } from '../lib/i18n'
import RamadanRing from './RamadanRing.vue'
import { now } from './state'

const today = computed(() => keyOf('day', now.value))
const ramadan = computed(() => askedRamadan(today.value))
const owed = computed(() => owedFasts())
const when = computed(() => {
  if (!ramadan.value) return ''
  const left = dayNumber(ramadan.value.start) - dayNumber(today.value)
  return left > 0 ? t.value.fasting.ramadanIn(left) : t.value.fasting.dayOf(1 - left, ramadan.value.days)
})
</script>

<template>
  <RamadanRing v-if="ramadan" :ramadan="ramadan" :today="today" />
  <div>
    <h2>{{ t.fasting.title }}</h2>
    <p>{{ when }}</p>
    <p v-if="owed" class="next whole">{{ t.fasting.owed(owed) }}</p>
  </div>
</template>
