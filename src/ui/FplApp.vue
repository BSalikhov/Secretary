<script setup lang="ts">
import { computed, ref } from 'vue'
import { fpl, myNumber, next, squad } from '../lib/fpl'
import { t } from '../lib/i18n'
import { syncStatus } from '../lib/sync'
import { loadFpl } from '../lib/fpl'
import BackLink from './BackLink.vue'
import FplFixtures from './FplFixtures.vue'
import FplPlayers from './FplPlayers.vue'
import FplRecord from './FplRecord.vue'
import FplReminder from './FplReminder.vue'
import FplStart from './FplStart.vue'
import FplTeamPage from './FplTeamPage.vue'
import FplWeek from './FplWeek.vue'
import Icon from './Icon.vue'
import { now, route } from './state'
import { dayAndTime, useFpl } from './useFpl'

useFpl()
const PAGES = { '': FplWeek, team: FplTeamPage, players: FplPlayers, fixtures: FplFixtures, record: FplRecord }
type Page = keyof typeof PAGES
const page = computed(() => (Object.hasOwn(PAGES, route.value[1] ?? '') ? route.value[1] ?? '' : '') as Page)
const current = (p: string) => (page.value === 'record' ? '' : page.value) === p && !['reminder', 'start'].includes(route.value[1]!) ? 'page' : undefined
const starting = computed(() => route.value[1] === 'start' || !myNumber.value)
/** Everything the page needs is here. */
const ready = computed(() => fpl.value.league && next.value && squad.value)
const first = ref<number>()
function compare(id: number) { first.value = id; location.hash = '#/fantasy/players' }
const NAV = [['', 'week', 'week'], ['team', 'team', 'team'], ['players', 'search', 'players'], ['fixtures', 'plan', 'fixtures']] as const
</script>

<template>
  <div class="frame">
    <nav class="main" :aria-label="t.fantasy.title">
      <a href="#/" class="only-wide"><Icon name="home" />{{ t.home }}<span v-if="syncStatus.error" class="dot" role="img" :aria-label="t.syncProblem" /></a>
      <a v-for="[p, icon, name] in NAV" :key="p" :href="`#/fantasy${p && '/'}${p}`" :aria-current="current(p)"><Icon :name="icon" />{{ t.fantasy[name] }}</a>
      <!-- On phones, the bell at the top of This week leads there. -->
      <a href="#/fantasy/reminder" class="only-wide" :aria-current="route[1] === 'reminder' ? 'page' : undefined"><Icon name="bell" />{{ t.fantasy.remind.title }}</a>
    </nav>
    <div class="content">
      <FplReminder v-if="route[1] === 'reminder'" />
      <FplStart v-else-if="starting" />
      <component :is="PAGES[page]" v-else-if="ready" :key="page" :first="page === 'players' ? first : undefined" @compare="compare">
        <p v-if="fpl.error" class="error stale" role="status">{{ fpl.error.message }}<small>{{ t.fantasy.updated(dayAndTime(Math.min(fpl.league!.at, fpl.team!.at))) }}</small></p>
      </component>
      <main v-else class="page">
        <div class="title"><BackLink /><h1>{{ t.fantasy.title }}</h1></div>
        <p v-if="fpl.league && !next" class="lead">{{ t.fantasy.over }}</p>
        <template v-else-if="fpl.error"><p class="error" role="alert">{{ fpl.error.message }}</p><button class="another" @click="loadFpl(now.getTime(), true)">{{ t.fantasy.retry }}</button></template>
        <p v-else class="lead" role="status">{{ t.fantasy.loading }}</p>
      </main>
    </div>
  </div>
</template>
