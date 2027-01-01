<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { dayReadings, didRead, yearTotals } from '../lib/books'
import { clock } from '../lib/bookText'
import { keyOf, label, rangeOf, shift } from '../lib/dates'
import { t } from '../lib/i18n'
import BackLink from './BackLink.vue'
import Icon from './Icon.vue'
import { now } from './state'
import { amountText, todayKey } from './useBook'

const { month: asked = '' } = defineProps<{ month?: string }>()
const current = computed(() => keyOf('month', now.value))
const month = computed(() => /^[12]\d{3}-(0[1-9]|1[0-2])$/.test(asked) ? asked : current.value)
const days = computed(() => {
  const [start, end] = rangeOf('month', month.value)
  return Array.from({ length: Math.round((end.getTime() - start.getTime()) / 864e5) }, (_, i) => {
    const key = `${month.value}-${String(i + 1).padStart(2, '0')}`, read = didRead(key), day = label('day', key)
    return { key, number: i + 1, read, future: key > todayKey(), name: read ? t.value.books.dayRead(day) : t.value.books.dayNot(day) }
  })
})
/** Empty cells before the 1st, so that Mondays stay in the first column. */
const blanks = computed(() => (rangeOf('month', month.value)[0].getDay() + 6) % 7)
const count = computed(() => days.value.filter(d => d.read).length)
const tapped = ref('')
watch(month, () => { tapped.value = '' })
/** The day that was tapped, or the last one with reading. */
const shown = computed(() => tapped.value || days.value.findLast(d => d.read)?.key)
const year = computed(() => month.value.slice(0, 4))
const totals = computed(() => yearTotals(year.value))
</script>

<template>
  <main class="page">
    <header class="period">
      <BackLink />
      <div class="heading">
        <h1>{{ label('month', month) }}</h1>
        <div class="pager">
          <a :href="`#/books/days/${shift('month', month, -1)}`" :aria-label="t.previousPeriod.month"><Icon name="previous" /></a>
          <a v-if="month < current" :href="`#/books/days/${shift('month', month, 1)}`" :aria-label="t.nextPeriod.month"><Icon name="next" /></a>
        </div>
      </div>
    </header>
    <p class="in-a-row">{{ count ? t.books.daysRead(count) : t.books.noDays }}</p>
    <div class="calendar">
      <span v-for="d in t.weekdays" :key="d" class="head" aria-hidden="true">{{ d }}</span>
      <span v-for="i in blanks" :key="`blank${i}`" />
      <component :is="d.future ? 'span' : 'button'" v-for="d in days" :key="d.key" class="day disk" :class="{ yes: d.read, shown: d.key === shown }"
        :aria-label="d.future ? undefined : d.name" :aria-current="d.key === todayKey() ? 'date' : undefined" @click="d.future || (tapped = d.key)">
        <i><b>{{ d.number }}</b></i>
      </component>
    </div>
    <section v-if="shown" aria-live="polite">
      <h2>{{ label('day', shown) }}</h2>
      <ul class="facts">
        <li v-for="r in dayReadings(shown)" :key="r.book.id">
          <a :href="`#/books/book/${r.book.id}`">{{ r.book.title }}</a>
          <b>{{ r.book.unit === 'minute' ? t.books.dayLine.minute(amountText(r.book, r.amount), clock(r.to)) : t.books.dayLine[r.book.unit](amountText(r.book, r.amount), r.to) }}</b>
        </li>
      </ul>
      <p v-if="!didRead(shown)" class="lead">{{ t.books.nothingThatDay }}</p>
    </section>
    <section>
      <h2>{{ t.books.inYear(year) }}</h2>
      <ul class="facts">
        <li><span>{{ t.books.booksFinished }}</span><b>{{ t.number(totals.finished) }}</b></li>
        <li><span>{{ t.books.pagesRead }}</span><b>{{ t.number(totals.pages) }}</b></li>
      </ul>
    </section>
  </main>
</template>
