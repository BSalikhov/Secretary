<script setup lang="ts">
// The day as an astrolabe shows it: 24 hours, noon at the top, midnight below.
// Each prayer's time is an arc that takes the colour of its mark. The saffron dot is the sun.
import { computed } from 'vue'
import { keyOf } from '../lib/dates'
import { t } from '../lib/i18n'
import { hourOf, markOf, nextPrayer, PRAYERS, slotOf, timeText } from '../lib/prayer'
import { now } from './state'

const { day, bare = false } = defineProps<{ day: string; /** Leaves out the text in the middle. */ bare?: boolean }>()
const C = 120, R = 100

function point(r: number, hour: number) {
  const a = ((hour - 12) / 24 - 0.25) * 2 * Math.PI
  return { x: C + r * Math.cos(a), y: C + r * Math.sin(a) }
}
/** From one hour to another, clockwise, with a little air at both ends. */
function arc(from: number, to: number) {
  const a = from + 0.12, b = to - 0.12, span = ((b - a) % 24 + 24) % 24
  const p = point(R, a), q = point(R, b)
  return `M${p.x} ${p.y}A${R} ${R} 0 ${span > 12 ? 1 : 0} 1 ${q.x} ${q.y}`
}
const arcs = computed(() => PRAYERS.map((p, i) => {
  const s = slotOf(day, p)
  return { p, mark: markOf(day, p) ?? 'none', d: s ? arc(hourOf(s.start), hourOf(s.end)) : arc(12 + i * 4.8, 12 + (i + 1) * 4.8) }
}))
const hasTimes = computed(() => !!slotOf(day, 'fajr'))
const isToday = computed(() => day === keyOf('day', now.value))
const sun = computed(() => isToday.value && hasTimes.value ? point(R, hourOf(now.value)) : undefined)
const ticks = Array.from({ length: 24 }, (_, h) => ({ a: point(84, h), b: point(h % 6 ? 80 : 75, h) }))
const prayed = computed(() => arcs.value.filter(a => a.mark !== 'none' && a.mark !== 'missed').length)
const next = computed(() => {
  const n = isToday.value ? nextPrayer(now.value) : undefined
  if (!n) return
  const min = Math.ceil((n.start.getTime() - now.value.getTime()) / 60_000)
  return { name: t.value.prayer.names[n.prayer], time: timeText(n.start), left: t.value.prayer.inTime(Math.floor(min / 60), min % 60) }
})
</script>

<template>
  <div class="prayer-dial">
    <svg class="arcs" viewBox="0 0 240 240" aria-hidden="true">
      <circle class="base" :cx="C" :cy="C" :r="R" />
      <path v-for="a in arcs" :key="a.p" :class="a.mark" :d="a.d" />
      <line v-for="(k, h) in ticks" :key="h" :x1="k.a.x" :y1="k.a.y" :x2="k.b.x" :y2="k.b.y" />
      <circle v-if="sun" class="sun" :cx="sun.x" :cy="sun.y" r="10" />
    </svg>
    <p v-if="!bare" class="middle">
      <template v-if="next"><span>{{ next.name }}</span><b>{{ next.time }}</b><span>{{ next.left }}</span></template>
      <span v-else>{{ t.prayer.ofFive(prayed) }}</span>
    </p>
  </div>
</template>
