<script setup lang="ts">
import { computed } from 'vue'
import { keyOf, label, rangeOf, relative, shift, type Horizon } from '../lib/dates'
import { noteText, setNote } from '../lib/items'
import { now } from './state'
import ItemList from './ItemList.vue'
import TextBox from './TextBox.vue'
import WeekStrip from './WeekStrip.vue'

const { route = [] } = defineProps<{ route?: string[] }>()
const TABS: Record<Horizon, string> = { day: 'Day', week: 'Week', month: 'Month', year: 'Year', later: '5-10 years' }
const VALID: Record<Horizon, RegExp> = {
  day: /^\d{4}-\d\d-\d\d$/, week: /^\d{4}-W\d\d$/, month: /^\d{4}-\d\d$/, year: /^\d{4}$/, later: /^later$/,
}

const h = computed(() => (route[0] && route[0] in TABS ? route[0] : 'week') as Horizon)
const current = computed(() => keyOf(h.value, now.value))
const period = computed(() => route[1] && VALID[h.value].test(route[1]) ? route[1] : current.value)
const full = computed(() => label(h.value, period.value))
const near = computed(() => relative(h.value, period.value, now.value))
const note = computed({
  get: () => noteText(`note:${h.value}:${period.value}`),
  set: text => setNote(`note:${h.value}:${period.value}`, text),
})
</script>

<template>
  <main class="page">
    <nav class="tabs" aria-label="Period length">
      <a v-for="(name, x) in TABS" :key="x" :href="`#/plan/${x}`" :aria-current="x === h ? 'page' : undefined">{{ name }}</a>
    </nav>
    <header class="period">
      <div>
        <h1>{{ full }}</h1>
        <p v-if="h !== 'later' && near !== full">{{ near }}</p>
      </div>
      <div v-if="h !== 'later'" class="pager">
        <a :href="`#/plan/${h}/${shift(h, period, -1)}`" :aria-label="`Previous ${h}`">Back</a>
        <a v-if="period !== current" :href="`#/plan/${h}`">Now</a>
        <a :href="`#/plan/${h}/${shift(h, period, 1)}`" :aria-label="`Next ${h}`">Next</a>
      </div>
    </header>
    <p v-if="h === 'later'" class="lead">Where you want your life to be. Yearly goals can serve these.</p>
    <WeekStrip v-if="h === 'week' || h === 'day'" :week="keyOf('week', rangeOf(h, period)[0])" :selected="h === 'day' ? period : undefined" />
    <ItemList :key="`${h}:${period}`" :horizon="h" :period="period" />
    <TextBox v-model="note" label="Notes" :hint="h === 'later' ? 'Why these matter to you' : 'What went well, what to change'" />
  </main>
</template>
