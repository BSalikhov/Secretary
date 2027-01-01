<script setup lang="ts">
import { computed, ref } from 'vue'
import { dayKey, dayNumber, keyOf, rangeOf } from '../lib/dates'
import { askedRamadan } from '../lib/fasting'
import { t } from '../lib/i18n'
import { amount, plan, readUpTo, removePlan, setPlan, startAgain, todaysPart } from '../lib/quran'
import BackLink from './BackLink.vue'
import Icon from './Icon.vue'
import { now, showToast } from './state'
import { goOnLink, placeText, todayWords } from './useQuran'

const today = computed(() => keyOf('day', now.value))
const current = computed(plan), state = computed(() => todaysPart(today.value)), words = computed(todayWords)
const date = (key: string) => rangeOf('day', key)[0]
const changing = ref(false), own = ref(false), from = ref(today.value), to = ref(dayKey(dayNumber(today.value) + 29))
const wrong = computed(() => !from.value || !to.value || to.value < from.value || to.value < today.value)
/** How much a day it takes, from what has been read. */
function pace(start: string, finish: string) {
  const { parts, pages } = amount(readUpTo(), dayNumber(finish) - dayNumber(start) + 1)
  return parts ? t.value.quran.partsADay(parts) : t.value.quran.pagesADay(pages)
}
const choices = computed(() => {
  const r = askedRamadan(today.value), list = [30, 60, 100].map(n => ({ name: t.value.quran.inDays(n), start: today.value, finish: dayKey(dayNumber(today.value) + n - 1) }))
  return (r ? [{ name: t.value.quran.inRamadan, start: r.start > today.value ? r.start : today.value, finish: r.end }, ...list] : list)
    .map(c => ({ ...c, pace: pace(c.start, c.finish), dates: t.value.range(date(c.start), date(c.finish)) }))
})
function make(start: string, finish: string) {
  showToast(t.value.quran.planSaved, setPlan(start, finish, today.value))
  changing.value = own.value = false
}
</script>

<template>
  <main class="page">
    <header class="period"><BackLink /><h1>{{ t.quran.planTitle }}</h1></header>
    <template v-if="current && !changing">
      <div class="place-card">
        <template v-if="words">
          <p>{{ words.done ? t.quran.doneToday : words.title }}</p><small v-if="!words.done">{{ words.upTo }}</small>
        </template>
        <p v-else-if="state?.state === 'before'">{{ t.quran.startsOn(t.dayMonth(date(current.start))) }}</p>
        <p v-else>{{ state?.state === 'finished' ? t.quran.whole : t.quran.planOver }}</p>
      </div>
      <a v-if="state?.state !== 'finished'" class="button stop" :href="goOnLink()">{{ t.quran.goOn }}</a>
      <ul class="facts">
        <li>{{ t.quran.firstDay }}<b>{{ t.dayMonth(date(current.start)) }}</b></li>
        <li>{{ t.quran.lastDay }}<b>{{ t.dayMonth(date(current.finish)) }}</b></li>
        <li v-if="words">{{ t.quran.daysLeft }}<b>{{ words.days }}</b></li>
      </ul>
      <p v-if="readUpTo()" class="lead hint">{{ t.quran.readUpTo(placeText(readUpTo())) }}</p>
      <div class="actions">
        <button class="quiet" @click="changing = true">{{ t.quran.changePlan }}</button>
        <button class="danger" @click="showToast(t.quran.planRemoved, removePlan())">{{ t.quran.removePlan }}</button>
      </div>
    </template>
    <template v-else>
      <p class="lead">{{ t.quran.planLead }}</p>
      <button v-for="c in choices" :key="c.name" class="calculate" @click="make(c.start, c.finish)">
        <Icon name="plan" /><span><b>{{ c.name }}</b> <small>{{ c.pace }}</small> <small>{{ c.dates }}</small></span>
      </button>
      <button v-if="!own" class="quiet fill" @click="own = true">{{ t.quran.chooseDay }}</button>
      <form v-else class="own-days" @submit.prevent="make(from, to)">
        <div class="fields">
          <label>{{ t.quran.firstDay }}<input v-model="from" type="date"></label>
          <label>{{ t.quran.lastDay }}<input v-model="to" type="date" :min="today"></label>
        </div>
        <p v-if="wrong" class="error" role="alert">{{ t.quran.wrongDays }}</p>
        <p v-else class="lead hint">{{ pace(from, to) }}</p>
        <button :disabled="wrong">{{ t.quran.makePlan }}</button>
      </form>
      <button v-if="changing" class="plain-button" @click="changing = false">{{ t.cancel }}</button>
    </template>
    <section v-if="readUpTo()">
      <button class="quiet" @click="showToast(t.quran.againToast, startAgain())">{{ t.quran.again }}</button>
    </section>
  </main>
</template>
