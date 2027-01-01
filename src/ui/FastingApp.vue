<script setup lang="ts">
import { computed } from 'vue'
import { t } from '../lib/i18n'
import { syncStatus } from '../lib/sync'
import FastingDay from './FastingDay.vue'
import FastingHistory from './FastingHistory.vue'
import FastingMakeUp from './FastingMakeUp.vue'
import Icon from './Icon.vue'
import { route } from './state'

const page = computed(() => ['history', 'makeup'].includes(route.value[1]!) ? route.value[1]! : '')
const current = (p: string) => page.value === p ? 'page' : undefined
</script>

<template>
  <div class="frame">
    <nav class="main" :aria-label="t.fasting.title">
      <a href="#/" class="only-wide"><Icon name="home" />{{ t.home }}<span v-if="syncStatus.error" class="dot" role="img" :aria-label="t.syncProblem" /></a>
      <a href="#/fasting" :aria-current="current('')"><Icon name="moon" />{{ t.today }}</a>
      <a href="#/fasting/history" :aria-current="current('history')"><Icon name="plan" />{{ t.fasting.calendar }}</a>
      <a href="#/fasting/makeup" :aria-current="current('makeup')"><Icon name="makeup" />{{ t.prayer.makeUp }}</a>
    </nav>
    <div class="content">
      <FastingHistory v-if="page === 'history'" :month="route[2]" />
      <FastingMakeUp v-else-if="page === 'makeup'" />
      <FastingDay v-else />
    </div>
  </div>
</template>
