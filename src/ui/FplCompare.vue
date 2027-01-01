<script setup lang="ts">
import { computed } from 'vue'
import { points } from '../lib/fpl'
import { t } from '../lib/i18n'
import FplClub from './FplClub.vue'
import { dec, inFive, matchText, player, pointsAt } from './useFpl'

const { a, b } = defineProps<{ a: number; b: number; labels?: [string, string] }>()
const two = computed(() => [a, b].map(id => player(id)!))
const rows = computed(() => {
  const text = t.value.fantasy, c = text.compare, m = points.value!, sum = (id: number) => m.recent(id).points.reduce((n: number, x) => n + (x ?? 0), 0)
  const row = (name: string, f: (id: number) => number, show: (n: number) => string = String, low = false) => {
    const [x, y] = [show(f(a)), show(f(b))], d = (f(a) - f(b)) * (low ? -1 : 1)
    // Equal as shown is equal.
    return { name, x, y, best: x === y ? 0 : d > 0 ? 1 : 2 }
  }
  return [
    row(c.now, id => pointsAt(id), dec), row(c.five, inFive, dec), row(c.starts, id => m.recent(id).starts), row(c.threat, m.threat, n => n.toLocaleString(text.dec(.5) === '0.5' ? 'en-GB' : 'ru', { maximumFractionDigits: 2, minimumFractionDigits: 2 })),
    row(c.last, sum), row(c.price, id => player(id)!.price, text.price, true),
  ]
})
</script>

<template>
  <div class="versus">
    <div v-for="(p, n) in two" :key="p.id"><small>{{ labels?.[n] ?? t.fantasy.positionNames[p.pos - 1] }}</small><b>{{ p.name }}</b><FplClub :club="p.club" /><span>{{ t.fantasy.price(p.price) }}</span></div>
  </div>
  <slot />
  <table class="compare">
    <tbody>
      <tr v-for="r in rows" :key="r.name"><td :class="{ best: r.best === 1 }">{{ r.x }}</td><th scope="row">{{ r.name }}</th><td :class="{ best: r.best === 2 }">{{ r.y }}</td></tr>
      <tr><td v-for="p in two.slice(0, 1)" :key="p.id" class="small"><div v-for="k in 3" :key="k">{{ matchText(p.club, k - 1) }}</div></td><th scope="row">{{ t.fantasy.compare.next }}</th><td class="small"><div v-for="k in 3" :key="k">{{ matchText(two[1]!.club, k - 1) }}</div></td></tr>
    </tbody>
  </table>
</template>
