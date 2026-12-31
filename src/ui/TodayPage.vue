<script setup lang="ts">
import { computed } from 'vue'
import { keyOf, label, relative, reviewYear } from '../lib/dates'
import { t } from '../lib/i18n'
import { noteText } from '../lib/items'
import { records } from '../lib/store'
import BackLink from './BackLink.vue'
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
      <div class="title">
        <BackLink />
        <h1>{{ label('day', today) }}</h1>
      </div>
      <Dial />
      <WeekStrip :week="keyOf('week', now)" />
    </header>
    <div class="lists">
      <p v-if="intention" class="intention">{{ intention }}</p>
      <a v-if="inSeason" class="season" :href="`#/review/${year}`">
        <b>{{ review && !review.deleted ? t.continueReview(year) : t.startReview(year) }}</b>
        <span>{{ t.reviewInvite }}</span>
      </a>
      <section>
        <h2>{{ t.today }}</h2>
        <ItemList horizon="day" :period="today" />
      </section>
      <section>
        <h2>{{ relative('week', keyOf('week', now), now) }}</h2>
        <ItemList horizon="week" :period="keyOf('week', now)" />
      </section>
    </div>
  </main>
</template>
