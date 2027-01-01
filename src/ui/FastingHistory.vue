<script setup lang="ts">
import { computed, ref } from 'vue'
import { keyOf, label, rangeOf, shift } from '../lib/dates'
import { fastMark, ramadanOf } from '../lib/fasting'
import { t } from '../lib/i18n'
import BackLink from './BackLink.vue'
import FastAnswers from './FastAnswers.vue'
import Icon from './Icon.vue'
import RamadanList from './RamadanList.vue'
import Sheet from './Sheet.vue'
import { now } from './state'

const { month: asked = '' } = defineProps<{ month?: string }>()
const today = computed(() => keyOf('day', now.value))
const current = computed(() => keyOf('month', now.value))
const month = computed(() => /^[12]\d{3}-(0[1-9]|1[0-2])$/.test(asked) ? asked : current.value)
const days = computed(() => {
  const [start, end] = rangeOf('month', month.value), text = t.value.fasting
  return Array.from({ length: Math.round((end.getTime() - start.getTime()) / 864e5) }, (_, i) => {
    const key = `${month.value}-${String(i + 1).padStart(2, '0')}`, mark = fastMark(key), ramadan = !!ramadanOf(key)
    return { key, number: i + 1, mark, ramadan, future: key > today.value, name: [label('day', key), ...ramadan ? [text.inRamadan] : [], mark ? text.marks[mark] : text.notMarked].join(', ') }
  })
})
/** Empty cells before the 1st, so that Mondays stay in the first column. */
const blanks = computed(() => (rangeOf('month', month.value)[0].getDay() + 6) % 7)
const open = ref<string>()
</script>

<template>
  <main class="page">
    <header class="period">
      <BackLink />
      <div class="heading">
        <h1>{{ label('month', month) }}</h1>
        <div class="pager">
          <a :href="`#/fasting/history/${shift('month', month, -1)}`" :aria-label="t.previousPeriod.month"><Icon name="previous" /></a>
          <a v-if="month < current" :href="`#/fasting/history/${shift('month', month, 1)}`" :aria-label="t.nextPeriod.month"><Icon name="next" /></a>
        </div>
      </div>
    </header>
    <div class="calendar">
      <span v-for="d in t.weekdays" :key="d" class="head" aria-hidden="true">{{ d }}</span>
      <span v-for="i in blanks" :key="`blank${i}`" />
      <component :is="d.future ? 'span' : 'button'" v-for="d in days" :key="d.key" class="day" :class="{ ramadan: d.ramadan }"
        :aria-label="d.future ? undefined : d.name" :aria-current="d.key === today ? 'date' : undefined" @click="d.future || (open = d.key)">
        <i><svg class="ring" viewBox="0 0 40 40" aria-hidden="true"><circle :class="d.mark ?? 'none'" cx="20" cy="20" r="17" /></svg><b>{{ d.number }}</b></i>
      </component>
    </div>
    <p class="legend">
      <span class="in-ramadan">{{ t.fasting.ramadan }}</span><span v-for="(name, m) in t.fasting.legend" :key="m" :class="m">{{ name }}</span>
    </p>
    <RamadanList />
    <Sheet v-if="open" :title="label('day', open)" @close="open = undefined"><FastAnswers :day="open" @done="open = undefined" /></Sheet>
  </main>
</template>
