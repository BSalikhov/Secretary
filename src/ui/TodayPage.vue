<script setup lang="ts">
import { computed } from 'vue'
import { keyOf, label, reviewYear } from '../lib/dates'
import { noteText } from '../lib/items'
import { records } from '../lib/store'
import { now } from './state'
import Dial from './Dial.vue'
import ItemList from './ItemList.vue'
import WeekStrip from './WeekStrip.vue'

const today = computed(() => keyOf('day', now.value))
const year = computed(() => reviewYear(now.value))
const review = computed(() => records.value[`review:${year.value}`])
const inSeason = computed(() => [0, 11].includes(now.value.getMonth()) && !review.value?.finished)
const intention = computed(() => noteText(`intention:${now.value.getFullYear()}`))
</script>

<template>
  <main class="today">
    <header class="sky">
      <h1>{{ label('day', today) }}</h1>
      <Dial />
      <WeekStrip :week="keyOf('week', now)" />
    </header>
    <div class="lists">
      <p v-if="intention" class="intention">{{ intention }}</p>
      <a v-if="inSeason" class="season" :href="`#/review/${year}`">
        <b>{{ review && !review.deleted ? `Continue your ${year} review` : `Close ${year}, open ${year + 1}` }}</b>
        <span>Look back at the year, then set your goals for the next one.</span>
      </a>
      <section>
        <h2>Today</h2>
        <ItemList horizon="day" :period="today" />
      </section>
      <section>
        <h2>This week</h2>
        <ItemList horizon="week" :period="keyOf('week', now)" />
      </section>
    </div>
  </main>
</template>
