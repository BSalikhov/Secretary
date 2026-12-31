<script setup lang="ts">
// An astrolabe of nested time: each ring is a period, filled as far as it has run.
import { computed } from 'vue'
import { elapsed, keyOf, rangeOf, relative, type Horizon } from '../lib/dates'
import { t } from '../lib/i18n'
import { average, visible } from '../lib/items'
import { all, now } from './state'

/** `bare` leaves out the links to each period. */
defineProps<{ bare?: boolean }>()

const C = 120
const RADII = { year: 108, month: 90, week: 72, day: 54 }

function point(r: number, turn: number) {
  const a = (turn - 0.25) * 2 * Math.PI
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) }
}
function parts(h: Horizon) {
  if (h !== 'month') return { year: 12, week: 7, day: 24, later: 0 }[h]
  const [a, b] = rangeOf(h, keyOf(h, now.value))
  return Math.round((b.getTime() - a.getTime()) / 864e5)
}
const rings = computed(() => (Object.keys(RADII) as (keyof typeof RADII)[]).map((h) => {
  const r = RADII[h], key = keyOf(h, now.value), gone = elapsed(h, now.value), n = parts(h)
  const live = visible(all.value, h, key, now.value).filter(i => i.state === 'open' || i.state === 'done')
  return {
    h, r, key,
    length: 2 * Math.PI * r, gone,
    now: point(r, gone),
    ticks: Array.from({ length: n }, (_, i) => [point(r - 5, i / n), point(r + 5, i / n)] as const),
    name: h === 'year' ? key : relative(h, key, now.value),
    done: live.length ? t.value.donePercent(average(all.value, live)) : t.value.noPlans,
  }
}))
</script>

<template>
  <div class="dial" :class="{ bare }">
    <svg viewBox="0 0 240 240" aria-hidden="true">
      <g v-for="g in rings" :key="g.h">
        <circle class="track" :cx="C" :cy="C" :r="g.r" />
        <circle class="gone" :cx="C" :cy="C" :r="g.r" :stroke-dasharray="`${g.gone * g.length} ${g.length}`" :transform="`rotate(-90 ${C} ${C})`" />
        <line v-for="([a, b], i) in g.ticks" :key="i" class="tick" :x1="a.x" :y1="a.y" :x2="b.x" :y2="b.y" />
        <circle class="now" :cx="g.now.x" :cy="g.now.y" r="5.5" />
      </g>
      <rect class="star" :x="C - 27" :y="C - 27" width="54" height="54" />
      <rect class="star" :x="C - 27" :y="C - 27" width="54" height="54" :transform="`rotate(45 ${C} ${C})`" />
      <text :x="C" :y="C + 3">{{ now.getDate() }}</text>
      <text class="month" :x="C" :y="C + 18">{{ t.monthShort(now) }}</text>
    </svg>
    <nav v-if="!bare" :aria-label="t.plansByPeriod">
      <a v-for="g in rings" :key="g.h" :href="`#/plan/${g.h}/${g.key}`">
        <b>{{ g.name }}</b>{{ ' ' }}<span>{{ t.gonePercent(Math.floor(g.gone * 100)) }}</span>{{ ' ' }}<span>{{ g.done }}</span>
      </a>
    </nav>
  </div>
</template>
