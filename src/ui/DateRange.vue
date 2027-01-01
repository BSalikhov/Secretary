<script setup lang="ts">
// Two dates for a calculator, and what is wrong with them. Both dates count.
import { computed } from 'vue'
import { checkDates, dayKey, dayNumber, keyOf, OLDEST } from '../lib/dates'
import { t } from '../lib/i18n'
import { now } from './state'

const from = defineModel<string>('from', { required: true }), to = defineModel<string>('to', { required: true })
const today = computed(() => keyOf('day', now.value))
const yesterday = computed(() => dayKey(dayNumber(today.value) - 1))
const problem = computed(() => checkDates(from.value, to.value, today.value))
</script>

<template>
  <div class="fields">
    <label>{{ t.calc.from }}<input v-model="from" type="date" :min="OLDEST" :max="yesterday"></label>
    <label>{{ t.calc.to }}<input v-model="to" type="date" :min="OLDEST" :max="yesterday"></label>
  </div>
  <p v-if="problem && problem !== 'incomplete'" class="error" role="alert">{{ t.calc.problems[problem] }}</p>
  <p v-else-if="problem" class="lead hint">{{ t.calc.lead }}</p>
</template>
