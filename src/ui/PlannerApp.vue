<script setup lang="ts">
import { computed } from 'vue'
import { keyOf } from '../lib/dates'
import { syncStatus } from '../lib/sync'
import Icon from './Icon.vue'
import PlanPage from './PlanPage.vue'
import QuickAdd from './QuickAdd.vue'
import ReviewPage from './ReviewPage.vue'
import { now, quickAddOpen, route } from './state'
import TodayPage from './TodayPage.vue'

const page = computed(() => route.value[0])
const rest = computed(() => route.value.slice(1))
const periods = computed(() => [['week', 'This week'], ['month', 'This month'], ['year', keyOf('year', now.value)], ['later', '5 to 10 years']] as const)
const current = (p: string) => page.value === p ? 'page' : undefined
</script>

<template>
  <div class="planner">
    <nav class="main" aria-label="Planner">
      <a href="#/"><Icon name="home" />Home<span v-if="syncStatus.error" class="dot" role="img" aria-label="Sync problem" /></a>
      <a href="#/today" :aria-current="current('today')"><Icon name="today" />Today</a>
      <button class="new" aria-label="New" aria-keyshortcuts="n" @click="quickAddOpen = true"><Icon name="plus" /><span>New</span></button>
      <a href="#/plan" :aria-current="current('plan')"><Icon name="plan" />Plan</a>
      <span class="periods">
        <a v-for="[h, name] in periods" :key="h" :href="`#/plan/${h}`" :aria-current="page === 'plan' && (rest[0] ?? 'week') === h ? 'true' : undefined">{{ name }}</a>
      </span>
      <a href="#/review" :aria-current="current('review')"><Icon name="review" />Review</a>
    </nav>
    <div class="content">
      <PlanPage v-if="page === 'plan'" :route="rest" />
      <ReviewPage v-else-if="page === 'review'" :route="rest" />
      <TodayPage v-else />
    </div>
    <QuickAdd v-if="quickAddOpen" @close="quickAddOpen = false" />
  </div>
</template>
