<script setup lang="ts">
import { computed } from 'vue'
import { keyOf, label, rangeOf, shift } from '../lib/dates'
import { t } from '../lib/i18n'
import { markOf, PRAYERS, streak, tally } from '../lib/prayer'
import BackLink from './BackLink.vue'
import DayRing from './DayRing.vue'
import Icon from './Icon.vue'
import { now } from './state'

const { month: asked = '' } = defineProps<{ month?: string }>()
const today = computed(() => keyOf('day', now.value))
const current = computed(() => keyOf('month', now.value))
const month = computed(() => /^\d{4}-(0[1-9]|1[0-2])$/.test(asked) ? asked : current.value)
const days = computed(() => {
  const [start, end] = rangeOf('month', month.value)
  const count = Math.round((end.getTime() - start.getTime()) / 864e5)
  return Array.from({ length: count }, (_, i) => {
    const key = `${month.value}-${String(i + 1).padStart(2, '0')}`
    const n = PRAYERS.filter(p => { const m = markOf(key, p); return m && m !== 'missed' }).length
    return { key, number: i + 1, future: key > today.value, name: `${label('day', key)}, ${t.value.prayer.ofFive(n)}` }
  })
})
/** Empty cells before the 1st, so that Mondays stay in the first column. */
const blanks = computed(() => (rangeOf('month', month.value)[0].getDay() + 6) % 7)
const counts = computed(() => tally(month.value))
const marked = computed(() => PRAYERS.some(p => counts.value[p].marked))
const worst = computed(() => {
  const [a, b] = [...PRAYERS].sort((x, y) => counts.value[y].missed - counts.value[x].missed)
  return counts.value[a!].missed > counts.value[b!].missed ? a : undefined
})
const row = computed(() => streak(today.value))
</script>

<template>
  <main class="page">
    <header class="period">
      <BackLink />
      <div class="heading">
        <h1>{{ label('month', month) }}</h1>
        <div class="pager">
          <a :href="`#/prayer/history/${shift('month', month, -1)}`" :aria-label="t.previousPeriod.month"><Icon name="previous" /></a>
          <a v-if="month < current" :href="`#/prayer/history/${shift('month', month, 1)}`" :aria-label="t.nextPeriod.month"><Icon name="next" /></a>
        </div>
      </div>
    </header>
    <p v-if="row > 1" class="in-a-row">{{ t.prayer.inARow(row) }}</p>
    <div class="calendar">
      <span v-for="d in t.weekdays" :key="d" class="head" aria-hidden="true">{{ d }}</span>
      <span v-for="i in blanks" :key="`blank${i}`" />
      <component :is="d.future ? 'span' : 'a'" v-for="d in days" :key="d.key" class="day" :href="d.future ? undefined : `#/prayer/${d.key}`"
        :aria-label="d.future ? undefined : d.name" :aria-current="d.key === today ? 'date' : undefined">
        <i><DayRing :day="d.key" /><b>{{ d.number }}</b></i>
      </component>
    </div>
    <p class="legend">
      <span class="ontime">{{ t.prayer.marks.ontime }}</span><span class="late">{{ t.prayer.lateOrMadeUp }}</span><span class="missed">{{ t.prayer.marks.missed }}</span>
    </p>
    <section>
      <h2>{{ t.prayer.byPrayer }}</h2>
      <p v-if="!marked" class="lead">{{ t.prayer.nothingMarked }}</p>
      <template v-else>
        <p v-if="worst" class="lead">{{ t.prayer.mostMissed(t.prayer.names[worst]) }}</p>
        <ul class="shares">
          <template v-for="p in PRAYERS" :key="p">
            <li v-if="counts[p].marked">
              <b>{{ t.prayer.names[p] }}</b><span>{{ t.prayer.onTimeOf(counts[p].ontime, counts[p].marked) }}</span>
              <div class="bar" :style="{ '--percent': `${counts[p].ontime / counts[p].marked * 100}%` }" />
            </li>
          </template>
        </ul>
      </template>
    </section>
  </main>
</template>
