<script setup lang="ts">
// How many fasts were missed between two dates: every Ramadan between them, each with its own number.
import { computed, ref } from 'vue'
import { checkDates, dayKey, dayNumber, keyOf, rangeOf } from '../lib/dates'
import { earlierFasts, missedBetween, saveMissed } from '../lib/fasting'
import { t } from '../lib/i18n'
import DateRange from './DateRange.vue'
import Sheet from './Sheet.vue'
import { now, showToast } from './state'

const emit = defineEmits<{ close: [] }>()
const today = computed(() => keyOf('day', now.value))
const from = ref(''), to = ref(dayKey(dayNumber(today.value) - 1))
/** Numbers typed here, by Hijri year. They win over the calculated ones. */
const typed = ref<Record<number, number>>({})
const ready = computed(() => !checkDates(from.value, to.value, today.value))
const list = computed(() => ready.value
  ? missedBetween(from.value, to.value).map(m => ({ ...m, missed: Math.min(typed.value[m.ramadan.year] ?? m.missed, m.max) })) : [])
const total = computed(() => list.value.reduce((n, m) => n + m.missed, 0))
const replace = ref(false)

const read = (e: Event) => Math.max(0, Math.trunc(Number((e.target as HTMLInputElement).value)) || 0)
const enter = (year: number, e: Event) => { typed.value = { ...typed.value, [year]: read(e) } }
/** Emptied, it brings the calculated numbers back. */
const enterAll = (e: Event) => {
  typed.value = (e.target as HTMLInputElement).value ? Object.fromEntries(list.value.map(m => [m.ramadan.year, read(e)])) : {}
}
const date = (key: string) => rangeOf('day', key)[0]
function add() {
  const undo = saveMissed(list.value, replace.value)
  emit('close')
  showToast(t.value.calc.added, undo)
}
</script>

<template>
  <Sheet :title="t.calc.title" :close-label="t.cancel" @close="emit('close')">
    <form class="calculator" @submit.prevent="add">
      <DateRange v-model:from="from" v-model:to="to" />
      <p v-if="ready && !list.length" class="lead hint" role="status">{{ t.fasting.none }}</p>
      <template v-else-if="ready">
        <div class="result" role="status"><b>{{ t.fasting.total(total) }}</b><span>{{ t.fasting.count(list.length) }}</span></div>
        <p class="lead">{{ t.fasting.eachLead }}</p>
        <div v-if="list.length > 1" class="number">
          <label for="each">{{ t.fasting.each }}</label>
          <input id="each" type="number" inputmode="numeric" min="0" max="30" @input="enterAll">
        </div>
        <div v-for="m in list" :key="m.ramadan.year" class="number">
          <label :for="`r${m.ramadan.year}`">{{ t.fasting.ramadanOf(date(m.ramadan.start).getFullYear()) }}
            <small>{{ t.range(date(m.ramadan.start), date(m.ramadan.end)) }}<template v-if="m.saved"><br>{{ t.fasting.alreadyAdded }}</template></small></label>
          <input :id="`r${m.ramadan.year}`" type="number" inputmode="numeric" min="0" :max="m.max" :value="m.missed" @input="enter(m.ramadan.year, $event)" @blur="($event.target as HTMLInputElement).value = String(m.missed)">
        </div>
        <label v-if="earlierFasts()" class="switch"><span>{{ t.fasting.replace(earlierFasts()) }}</span><input v-model="replace" type="checkbox"></label>
      </template>
      <div class="finish"><button :disabled="!total && !list.some(m => m.saved)">{{ t.calc.add }}</button></div>
    </form>
  </Sheet>
</template>
