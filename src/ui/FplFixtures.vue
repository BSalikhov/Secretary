<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { fpl, next, points, squad } from '../lib/fpl'
import { AHEAD } from '../lib/fplAdvice'
import { t } from '../lib/i18n'
import BackLink from './BackLink.vue'
import FplClub from './FplClub.vue'
import { clubCode, player } from './useFpl'

const view = ref<'attack' | 'defence'>('attack'), name = useId()
const weeks = computed(() => Array.from({ length: AHEAD }, (_, k) => next.value!.id + k).filter(g => fpl.value.league!.gameweeks.some(w => w.id === g)))
/** What a match is worth: goals to score, or goals not to concede. */
const worth = (m: { scored: number; conceded: number }) => view.value === 'attack' ? m.scored : -m.conceded
const mine = computed(() => new Set(squad.value?.order.map(id => player(id)?.club)))
const clubs = computed(() => {
  const m = points.value!, list = Object.keys(fpl.value.league!.clubs).map(Number).map(club => ({ club, weeks: weeks.value.map(g => m.fixture(club, g)) }))
  const total = (c: typeof list[number]) => c.weeks.flat().reduce((n, x) => n + (view.value === 'attack' ? x.scored : 2 - x.conceded), 0)
  return list.sort((a, b) => total(b) - total(a))
})
/** By share, so that there are always a few very easy and very hard ones. */
const steps = computed(() => { const all = clubs.value.flatMap(c => c.weeks.flat().map(worth)).sort((a, b) => b - a); return [.12, .35, .65, .88].map(q => all[Math.floor(q * all.length)]!) })
const level = (m: { scored: number; conceded: number }) => { const n = steps.value.findIndex(s => worth(m) > s); return n < 0 ? 5 : n + 1 }
</script>

<template>
  <main class="page">
    <div class="title"><BackLink /><h1>{{ t.fantasy.fixtures }}</h1></div>
    <slot />
    <div class="rate two"><div>
      <label><input v-model="view" type="radio" :name="name" value="attack"><span>{{ t.fantasy.forAttack }}</span></label>
      <label><input v-model="view" type="radio" :name="name" value="defence"><span>{{ t.fantasy.forDefence }}</span></label>
    </div></div>
    <p class="lead">{{ view === 'attack' ? t.fantasy.attackLead : t.fantasy.defenceLead }} {{ squad ? t.fantasy.outlined : '' }}</p>
    <div class="scale"><span v-for="(l, n) in t.fantasy.levels" :key="n" :class="`f${n + 1}`">{{ l }}</span></div>
    <table class="grid">
      <thead><tr><th scope="col">{{ t.fantasy.weekShort }}</th><th v-for="g in weeks" :key="g" scope="col">{{ g }}</th></tr></thead>
      <tbody>
        <tr v-for="c in clubs" :key="c.club">
          <th scope="row"><FplClub :club="c.club" :class="{ mine: mine.has(c.club) }" /></th>
          <td v-for="(w, n) in c.weeks" :key="n" :class="w[0] ? `f${level(w[0])}` : 'none'">
            <template v-for="(m, k) in w" :key="k">{{ clubCode(m.against) }}<small>{{ m.home ? t.fantasy.home : t.fantasy.away }}</small></template><span v-if="!w.length" :aria-label="t.fantasy.noMatch">–</span>
          </td>
        </tr>
      </tbody>
    </table>
  </main>
</template>
