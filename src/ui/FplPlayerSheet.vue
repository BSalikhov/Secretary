<script setup lang="ts">
import { computed } from 'vue'
import { next, points, setCaptain, squad } from '../lib/fpl'
import { t } from '../lib/i18n'
import FplClub from './FplClub.vue'
import Sheet from './Sheet.vue'
import { clubCode, dec, player, pointsAt, sayTeamPoints } from './useFpl'

const { id } = defineProps<{ id: number }>()
const emit = defineEmits<{ close: []; compare: [id: number] }>()
const p = computed(() => player(id)!)
const weeks = computed(() => [0, 1, 2, 3, 4].map(k => ({ k, x: pointsAt(id, k), on: points.value!.fixture(p.value.club, next.value!.id + k) })))
const level = (x: number) => x >= 5 ? 'f1' : x >= 4 ? 'f2' : x >= 3 ? 'f3' : x >= 2 ? 'f4' : 'f5'
const parts = computed(() => { const o = points.value!.of(id, next.value!.id), all = (['play', 'goals', 'clean', 'extra'] as const).map(k => ({ k, n: o[k] })), most = Math.max(1, ...all.map(a => a.n)); return all.map(a => ({ ...a, percent: `${Math.max(0, a.n) / most * 100}%` })) })
const last = computed(() => { const r = points.value!.recent(id); return r.minutes.map((min, i) => ({ min, points: r.points[i] ?? 0 })) })
const canLead = computed(() => squad.value?.order.slice(0, 11).includes(id) && squad.value.captain !== id)
function lead() { const undo = setCaptain(id); emit('close'); sayTeamPoints(undo) }
</script>

<template>
  <Sheet :title="p.name" @close="emit('close')">
    <p class="who-is"><FplClub :club="p.club" />{{ t.fantasy.positionNames[p.pos - 1] }}, {{ t.fantasy.price(p.price) }}</p>
    <p v-if="p.news" class="news"><small>{{ t.fantasy.newsFrom }}</small><span lang="en">{{ p.news }}</span></p>
    <h3>{{ t.fantasy.expected }}</h3>
    <div class="strip"><span v-for="w in weeks" :key="w.k" :class="level(w.x)">{{ dec(w.x) }}<small v-for="m in w.on" :key="`${m.against}${m.home}`">{{ clubCode(m.against) }}<br>{{ m.home ? t.fantasy.home : t.fantasy.away }}</small><small v-if="!w.on.length">{{ t.fantasy.noMatch }}</small></span></div>
    <h3>{{ t.fantasy.from(dec(pointsAt(id))) }}</h3>
    <ul class="parts"><li v-for="a in parts" :key="a.k"><span>{{ t.fantasy.parts[a.k] }}</span><b>{{ dec(a.n).replace('-', '−') }}</b><span class="bar" :style="{ '--percent': a.percent }" /></li></ul>
    <h3>{{ t.fantasy.lastFive }}</h3>
    <div class="strip"><span v-for="(w, n) in last" :key="n">{{ w.points }}<small>{{ t.fantasy.minutes(w.min) }}</small></span></div>
    <small>{{ t.fantasy.seasonLine(p.goals, p.assists, Math.round(p.owned)) }}</small>
    <div class="finish both">
      <button v-if="canLead" @click="lead">{{ t.fantasy.newCaptain(p.name) }}</button>
      <button :class="{ quiet: canLead }" @click="emit('compare', id)">{{ t.fantasy.compareWith }}</button>
    </div>
  </Sheet>
</template>
