<script setup lang="ts">
// A fast is made up on a day, so that day is asked for.
import { computed, ref } from 'vue'
import { dayKey, dayNumber, keyOf } from '../lib/dates'
import { fastId, fastMark, ramadanOf, setFast } from '../lib/fasting'
import { t } from '../lib/i18n'
import { undoPoint } from '../lib/store'
import Sheet from './Sheet.vue'
import { now, showToast } from './state'

const emit = defineEmits<{ close: [] }>()
const today = computed(() => keyOf('day', now.value))
const yesterday = computed(() => dayKey(dayNumber(today.value) - 1))
const other = ref('')
const complete = computed(() => /^[1-9]\d{3}-\d\d-\d\d$/.test(other.value))
const problem = (day: string) => day > today.value ? t.value.fasting.dayFuture : ramadanOf(day) ? t.value.fasting.dayInRamadan : fastMark(day) ? t.value.fasting.dayTaken : ''
function choose(day: string) {
  const undo = undoPoint([fastId(day)])
  setFast(day, 'makeup')
  emit('close')
  showToast(t.value.fasting.madeUp, undo)
}
</script>

<template>
  <Sheet :title="t.fasting.whichDay" :close-label="t.cancel" @close="emit('close')">
    <div class="two-days">
      <button :disabled="!!problem(today)" @click="choose(today)">{{ t.today }}</button>
      <button class="quiet" :disabled="!!problem(yesterday)" @click="choose(yesterday)">{{ t.fasting.yesterday }}</button>
    </div>
    <div class="fields another">
      <label class="wide">{{ t.fasting.anotherDay }}<input v-model="other" type="date" :max="today"></label>
    </div>
    <template v-if="complete">
      <p v-if="problem(other)" class="error" role="alert">{{ problem(other) }}</p>
      <button v-else class="wide-button" @click="choose(other)">{{ t.calc.save }}</button>
    </template>
  </Sheet>
</template>
