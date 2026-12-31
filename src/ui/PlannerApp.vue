<script setup lang="ts">
import { computed } from 'vue'
import { keyOf, whenChoices } from '../lib/dates'
import { t } from '../lib/i18n'
import { syncStatus } from '../lib/sync'
import Icon from './Icon.vue'
import PlanPage from './PlanPage.vue'
import QuickAdd from './QuickAdd.vue'
import ReviewPage from './ReviewPage.vue'
import { now, quickAddOpen, route } from './state'
import TodayPage from './TodayPage.vue'

const page = computed(() => route.value[0])
const rest = computed(() => route.value.slice(1))
const periods = computed(() => whenChoices(now.value).filter(c => c.h !== 'day' && c.period === keyOf(c.h, now.value)))
const current = (p: string) => page.value === p ? 'page' : undefined
</script>

<template>
  <div class="planner">
    <nav class="main" :aria-label="t.planner">
      <a href="#/"><Icon name="home" />{{ t.home }}<span v-if="syncStatus.error" class="dot" role="img" :aria-label="t.syncProblem" /></a>
      <a href="#/today" :aria-current="current('today')"><Icon name="today" />{{ t.today }}</a>
      <button class="new" :aria-label="t.newButton" aria-keyshortcuts="n" @click="quickAddOpen = true"><Icon name="plus" /><span>{{ t.newButton }}</span></button>
      <a href="#/plan" :aria-current="current('plan')"><Icon name="plan" />{{ t.plan }}</a>
      <span class="periods">
        <a v-for="{ h, name } in periods" :key="h" :href="`#/plan/${h}`" :aria-current="page === 'plan' && (rest[0] ?? 'week') === h ? 'true' : undefined">{{ name }}</a>
      </span>
      <a href="#/review" :aria-current="current('review')"><Icon name="review" />{{ t.review }}</a>
    </nav>
    <div class="content">
      <PlanPage v-if="page === 'plan'" :route="rest" />
      <ReviewPage v-else-if="page === 'review'" :route="rest" />
      <TodayPage v-else />
    </div>
    <QuickAdd v-if="quickAddOpen" @close="quickAddOpen = false" />
  </div>
</template>
