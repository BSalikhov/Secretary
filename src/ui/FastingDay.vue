<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { dayKey, dayNumber, keyOf, label, rangeOf } from '../lib/dates'
import { askedRamadan, fillRamadan, openFasts, owedFasts } from '../lib/fasting'
import { t } from '../lib/i18n'
import { prayerTimes, timeText } from '../lib/prayer'
import { checkReminders, reminderState } from '../lib/reminders'
import BackLink from './BackLink.vue'
import FastAnswers from './FastAnswers.vue'
import Icon from './Icon.vue'
import RamadanRing from './RamadanRing.vue'
import RamadanSheet from './RamadanSheet.vue'
import { now, showToast } from './state'

const today = computed(() => keyOf('day', now.value))
const ramadan = computed(() => askedRamadan(today.value))
const date = (key: string) => rangeOf('day', key)[0]
/** 1 on the first day of Ramadan; 0 or less before it. */
const dayOf = computed(() => ramadan.value ? dayNumber(today.value) - dayNumber(ramadan.value.start) + 1 : 0)
const times = computed(() => prayerTimes(today.value))
const owed = computed(() => owedFasts())

const yesterday = computed(() => dayKey(dayNumber(today.value) - 1))
const open = computed(() => dayOf.value > 1 ? openFasts(ramadan.value!.year, yesterday.value).length : 0)
const fill = () => showToast(t.value.fasting.filled, fillRamadan(ramadan.value!.year, yesterday.value))
const editing = ref(false)
onMounted(() => void checkReminders())
</script>

<template>
  <main class="today">
    <header class="sky">
      <div class="title"><BackLink /><h1>{{ label('day', today) }}</h1>
        <a href="#/prayer/reminders" class="bell" :class="{ on: reminderState === 'on' }" :aria-label="t.prayer.remind.title"><Icon name="bell" /></a>
      </div>
      <div v-if="ramadan" class="prayer-dial ramadan-dial">
        <RamadanRing :ramadan="ramadan" :today="today" />
        <p class="middle">
          <span>{{ t.fasting.ramadan }}</span>
          <template v-if="dayOf > 0"><b>{{ t.fasting.day(dayOf) }}</b><span>{{ t.fasting.ofDays(ramadan.days) }}</span></template>
          <template v-else><b>{{ t.fasting.days(1 - dayOf) }}</b><span>{{ t.fasting.until(t.dayMonth(date(ramadan.start))) }}</span></template>
        </p>
      </div>
    </header>
    <div class="lists">
      <section>
        <h2>{{ t.fasting.todayTitle }}</h2>
        <p v-if="times" class="lead">{{ t.fasting.hours(timeText(times.fajr), timeText(times.maghrib)) }}</p>
        <FastAnswers :day="today" />
      </section>
      <div v-if="open" class="open-days">
        <p>{{ t.fasting.openDays(open) }}</p>
        <div class="actions">
          <button @click="fill">{{ t.fasting.fillAll }}</button>
          <a class="button quiet" href="#/fasting/history">{{ t.fasting.calendar }}</a>
        </div>
      </div>
      <a class="calculate" href="#/fasting/makeup"><Icon :name="owed ? 'makeup' : 'calculator'" /><b>{{ owed ? t.fasting.owed(owed) : t.fasting.countMissed }}</b></a>
      <section v-if="ramadan">
        <h2>{{ t.fasting.ramadanOf(date(ramadan.start).getFullYear()) }}</h2>
        <p>{{ t.range(date(ramadan.start), date(ramadan.end)) }}</p>
        <p class="lead">{{ t.fasting.datesLead }}</p>
        <div class="actions">
          <button class="quiet" @click="editing = true">{{ t.fasting.changeDates }}</button>
          <a class="button quiet" href="#/prayer/reminders">{{ t.prayer.remind.title }}</a>
        </div>
      </section>
    </div>
    <RamadanSheet v-if="editing && ramadan" :year="ramadan.year" @close="editing = false" />
  </main>
</template>
