<script setup lang="ts">
import { computed } from 'vue'
import { keyOf } from '../lib/dates'
import { saveFailed } from '../lib/store'
import { syncStatus } from '../lib/sync'
import { now, quickAddOpen, route, toast } from './state'
import Icon from './Icon.vue'
import PlanPage from './PlanPage.vue'
import QuickAdd from './QuickAdd.vue'
import ReviewPage from './ReviewPage.vue'
import SettingsPage from './SettingsPage.vue'
import TodayPage from './TodayPage.vue'

const page = computed(() => ['plan', 'review', 'settings'].includes(route.value[0] ?? '') ? route.value[0] : 'today')
const rest = computed(() => route.value.slice(1))
const periods = computed(() => [['week', 'This week'], ['month', 'This month'], ['year', keyOf('year', now.value)], ['later', '5 to 10 years']] as const)
const current = (p: string) => page.value === p ? 'page' : undefined
function undo() {
  toast.value?.undo?.()
  toast.value = undefined
}
</script>

<template>
  <div class="shell">
    <nav class="main" aria-label="Main">
      <a href="#/today" :aria-current="current('today')"><Icon name="today" />Today</a>
      <a href="#/plan" :aria-current="current('plan')"><Icon name="plan" />Plan</a>
      <span class="periods">
        <a v-for="[h, name] in periods" :key="h" :href="`#/plan/${h}`" :aria-current="page === 'plan' && (rest[0] ?? 'week') === h ? 'true' : undefined">{{ name }}</a>
      </span>
      <button class="new" aria-label="New" aria-keyshortcuts="n" @click="quickAddOpen = true"><Icon name="plus" /><span>New</span></button>
      <a href="#/review" :aria-current="current('review')"><Icon name="review" />Review</a>
      <a href="#/settings" :aria-current="current('settings')">
        <Icon name="settings" />Settings<span v-if="syncStatus.error" class="dot" role="img" aria-label="Sync problem" />
      </a>
    </nav>
    <div class="content">
      <p v-if="saveFailed" class="error banner" role="alert">This device is out of storage, so new changes are not saved. Save a backup in Settings, then free some space.</p>
      <PlanPage v-if="page === 'plan'" :route="rest" />
      <ReviewPage v-else-if="page === 'review'" :route="rest" />
      <SettingsPage v-else-if="page === 'settings'" />
      <TodayPage v-else />
    </div>
    <div class="toast" role="status">
      <p v-if="toast"><span>{{ toast.text }}</span><button v-if="toast.undo" @click="undo">Undo</button></p>
    </div>
    <QuickAdd v-if="quickAddOpen" @close="quickAddOpen = false" />
  </div>
</template>
