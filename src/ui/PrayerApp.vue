<script setup lang="ts">
import { computed } from 'vue'
import { keyOf } from '../lib/dates'
import { t } from '../lib/i18n'
import { syncStatus } from '../lib/sync'
import Icon from './Icon.vue'
import PrayerDay from './PrayerDay.vue'
import PrayerHistory from './PrayerHistory.vue'
import PrayerMakeUp from './PrayerMakeUp.vue'
import PrayerReminders from './PrayerReminders.vue'
import PrayerTimesPage from './PrayerTimesPage.vue'
import { now, route } from './state'

const page = computed(() => route.value[1] ?? '')
const day = computed(() => /^\d{4}-\d\d-\d\d$/.test(page.value) ? page.value : keyOf('day', now.value))
const TABS = ['history', 'makeup', 'times', 'reminders']
const current = (p: string) => (TABS.includes(page.value) ? page.value : '') === p ? 'page' : undefined
</script>

<template>
  <div class="frame">
    <nav class="main" :aria-label="t.prayer.title">
      <a href="#/" class="only-wide"><Icon name="home" />{{ t.home }}<span v-if="syncStatus.error" class="dot" role="img" :aria-label="t.syncProblem" /></a>
      <a href="#/prayer" :aria-current="current('')"><Icon name="prayer" />{{ t.today }}</a>
      <a href="#/prayer/history" :aria-current="current('history')"><Icon name="plan" />{{ t.prayer.history }}</a>
      <a href="#/prayer/makeup" :aria-current="current('makeup')"><Icon name="makeup" />{{ t.prayer.makeUp }}</a>
      <a href="#/prayer/times" :aria-current="current('times')"><Icon name="clock" />{{ t.prayer.times }}</a>
      <!-- On phones, the bell at the top of Today leads there. -->
      <a href="#/prayer/reminders" class="only-wide" :aria-current="current('reminders')"><Icon name="bell" />{{ t.prayer.remind.title }}</a>
    </nav>
    <div class="content">
      <PrayerHistory v-if="page === 'history'" :month="route[2]" />
      <PrayerMakeUp v-else-if="page === 'makeup'" />
      <PrayerTimesPage v-else-if="page === 'times'" />
      <PrayerReminders v-else-if="page === 'reminders'" />
      <PrayerDay v-else :day="day" />
    </div>
  </div>
</template>
