<script setup lang="ts">
import { computed } from 'vue'
import { label } from '../lib/dates'
import { fastId, fastMark, ramadanOf, setFast, type FastMark } from '../lib/fasting'
import { t } from '../lib/i18n'
import { undoPoint } from '../lib/store'
import { showToast } from './state'

const { day } = defineProps<{ day: string }>()
const emit = defineEmits<{ done: [] }>()
const mark = computed(() => fastMark(day))
const choices = computed<FastMark[]>(() => ramadanOf(day) ? ['fasted', 'missed', 'out'] : ['makeup', 'extra'])
function choose(m: FastMark | undefined) {
  const undo = undoPoint([fastId(day)])
  setFast(day, m)
  if (m === 'missed') showToast(t.value.fasting.addedToMakeUp, undo)
  emit('done')
}
</script>

<template>
  <div class="answers fasts" role="group" :aria-label="label('day', day)">
    <button v-for="m in choices" :key="m" :class="m" :aria-pressed="mark === m" @click="choose(m)">{{ t.fasting.marks[m] }}</button>
    <button v-if="mark" class="clear" @click="choose(undefined)">{{ t.prayer.clear }}</button>
  </div>
  <small v-if="choices.length === 3" class="help">{{ t.fasting.help }}</small>
</template>
