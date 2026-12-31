<script setup lang="ts">
import { computed, ref } from 'vue'
import { t } from '../lib/i18n'
import { markOf, setMark, slotOf, statusOf, timeText, type Mark, type Prayer } from '../lib/prayer'
import { undoPoint } from '../lib/store'
import Icon from './Icon.vue'
import { now, showToast } from './state'

const { day, prayer, yesterday = false } = defineProps<{ day: string; prayer: Prayer; yesterday?: boolean }>()
const open = ref(false)
const slot = computed(() => slotOf(day, prayer))
const status = computed(() => statusOf(day, prayer, now.value))
const mark = computed(() => markOf(day, prayer))
const name = computed(() => yesterday ? t.value.prayer.fromYesterday(t.value.prayer.names[prayer]) : t.value.prayer.names[prayer])
const state = computed(() => {
  if (mark.value) return t.value.prayer.marks[mark.value]
  if (status.value === 'current') return t.value.prayer.nowUntil(timeText(slot.value!.end))
  return status.value === 'past' ? t.value.prayer.notMarked : ''
})
const icon = computed(() => mark.value === 'missed' ? 'cross' : mark.value === 'late' ? 'clock' : mark.value ? 'check' : undefined)

/** During its time there is only one likely answer. Afterwards, ask. */
function tap() {
  if (status.value === 'current' && !mark.value) setMark(day, prayer, 'ontime')
  else open.value = !open.value
}
function choose(m: Mark | undefined) {
  const undo = undoPoint([`prayer:${day}:${prayer}`])
  open.value = false
  setMark(day, prayer, m)
  if (m === 'missed') showToast(t.value.prayer.addedToMakeUp, undo)
}
</script>

<template>
  <li class="prayer" :class="[status, mark ?? 'none']">
    <button class="tap" :disabled="status === 'upcoming' && !mark" :aria-expanded="status === 'current' && !mark ? undefined : open" @click="tap">
      <span class="disc"><Icon v-if="icon" :name="icon" /></span>
      <span class="what"><b>{{ name }}</b>{{ ' ' }}<span v-if="state">{{ state }}</span></span>{{ ' ' }}
      <time v-if="slot">{{ timeText(slot.start) }}</time>
    </button>
    <div v-if="open" class="answers" role="group" :aria-label="name">
      <button v-for="m in (['ontime', 'late', 'missed'] as const)" :key="m" :class="m" :aria-pressed="mark === m" @click="choose(m)">{{ t.prayer.marks[m] }}</button>
      <button v-if="mark" class="clear" @click="choose(undefined)">{{ t.prayer.clear }}</button>
    </div>
  </li>
</template>
