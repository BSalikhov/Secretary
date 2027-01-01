<script setup lang="ts">
import { computed } from 'vue'
import { dayKey, dayNumber, keyOf, rangeOf } from '../lib/dates'
import { calculated, fastsIn, fillRamadan, missedBetween, openFasts, ramadan, saveMissed, setRamadanDates } from '../lib/fasting'
import { t } from '../lib/i18n'
import Icon from './Icon.vue'
import Sheet from './Sheet.vue'
import { now, showToast } from './state'

const { year } = defineProps<{ year: number }>()
const emit = defineEmits<{ close: [] }>()
const r = computed(() => ramadan(year)!)
const date = (key: string) => rangeOf('day', key)[0]
/** How far the first day has been moved. */
const moved = computed(() => dayNumber(r.value.start) - dayNumber(calculated(year)!.start))
const move = (by: number) => setRamadanDates(year, dayKey(dayNumber(r.value.start) + by), r.value.days)

const yesterday = computed(() => dayKey(dayNumber(keyOf('day', now.value)) - 1))
const number = computed(() => r.value.start <= yesterday.value ? missedBetween(r.value.start, yesterday.value)[0] : undefined)
const open = computed(() => openFasts(year, yesterday.value).length)
function enter(e: Event) {
  const input = e.target as HTMLInputElement, n = number.value!
  const missed = Math.max(0, Math.min(n.max, Math.trunc(Number(input.value)) || 0))
  saveMissed([{ ...n, missed }])
  input.value = String(fastsIn(year).missed)
}
function fill() {
  const undo = fillRamadan(year, yesterday.value)
  emit('close')
  showToast(t.value.fasting.filled, undo)
}
</script>

<template>
  <Sheet :title="t.fasting.ramadanOf(date(r.start).getFullYear())" @close="emit('close')">
    <p>{{ t.range(date(r.start), date(r.end)) }}</p>
    <div v-if="number" class="number">
      <label for="missed-in-all">{{ t.fasting.missedInAll }}</label>
      <input id="missed-in-all" type="number" inputmode="numeric" min="0" :max="number.max" :value="fastsIn(year).missed" @change="enter">
    </div>
    <button v-if="open" class="quiet fill" @click="fill">{{ t.fasting.fillRest(open) }}</button>
    <section class="dates">
      <h3>{{ t.fasting.dates }}</h3>
      <p class="lead">{{ t.fasting.datesLead }}</p>
      <div class="plain nudges">
        <b>{{ t.fasting.firstDay }}</b>
        <span class="nudge">
          <button class="quiet" :aria-label="t.fasting.earlier" :disabled="moved <= -2" @click="move(-1)"><Icon name="minus" /></button>
          <output>{{ t.dayMonth(date(r.start)) }}</output>
          <button class="quiet" :aria-label="t.fasting.later" :disabled="moved >= 2" @click="move(1)"><Icon name="plus" /></button>
        </span>
      </div>
      <fieldset class="rate two">
        <legend>{{ t.fasting.length }}</legend>
        <div>
          <label v-for="n in [29, 30]" :key="n"><input type="radio" name="length" :checked="r.days === n" @change="setRamadanDates(year, r.start, n)"><span>{{ t.fasting.days(n) }}</span></label>
        </div>
      </fieldset>
    </section>
  </Sheet>
</template>
