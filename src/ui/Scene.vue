<script setup lang="ts">
// The view behind everything: a snowy mountain over a meadow. The sky follows the time of day.
// The five lanterns on the trail are today's five prayers, Fajr at the bottom. Each lights up once it is prayed,
// and after all five a flag stands on the summit.
import { computed } from 'vue'
import { keyOf } from '../lib/dates'
import { markOf, PRAYERS } from '../lib/prayer'
import { sunAt } from '../lib/scene'
import { now, phase } from './state'

const NOON = { dawn: 7.3, day: 12.5, dusk: 17.2, night: 22 }
/** With a chosen sky, the sun stands where it belongs in that sky. */
const body = computed(() => {
  const real = sunAt(now.value), fits = real.moon === (phase.value === 'night')
  if (fits) return real
  const h = NOON[phase.value]
  return { ...sunAt(new Date(2027, 3, 1, Math.floor(h), (h % 1) * 60)), moon: phase.value === 'night' }
})
const lit = computed(() => PRAYERS.map(p => { const m = markOf(keyOf('day', now.value), p); return !!m && m !== 'missed' }))

const LANTERNS = [[486, 512], [572, 470], [512, 412], [604, 366], [556, 306]] as const
// Fixed, so that the sky is the same every night.
const scatter = (n: number) => { const s = Math.sin(n) * 43758.5453; return s - Math.floor(s) }
const stars = Array.from({ length: 180 }, (_, i) => ({ x: Math.round(scatter(i + 1) * 3600 - 1200), y: Math.round(scatter(i * 3.7 + 9) * 340), r: i % 7 ? 1.1 : 2 }))
/** Pines far away, and in front: place, foot, size. */
const pines = [[40, 1], [96, .8], [150, 1.05], [236, .85], [292, 1], [352, .8], [410, .9], [806, .85], [862, 1], [924, .8], [980, 1.1], [1046, .85], [1110, 1], [1168, .8]] as const
const front = [[300, 640, 1.9], [392, 618, 1.35], [470, 650, 1.7], [668, 628, 1.3], [872, 648, 1.9], [936, 622, 1.4]] as const
const PINE = 'M0-60 13-36H7L18-16H10L23 6H-23L-10-16H-18L-7-36H-13z'
</script>

<template>
  <div class="scene" aria-hidden="true">
    <svg viewBox="-1200 0 3600 700" preserveAspectRatio="xMidYMax slice">
      <radialGradient id="halo"><stop offset="0" stop-color="#ffd269" /><stop offset=".35" stop-color="#ffc95c" stop-opacity=".6" /><stop offset="1" stop-color="#ffc95c" stop-opacity="0" /></radialGradient>
      <g class="stars"><circle v-for="(s, i) in stars" :key="i" :cx="s.x" :cy="s.y" :r="s.r" /></g>
      <g :class="body.moon ? 'moon' : 'sun'" :transform="`translate(${body.x} ${body.y})`">
        <circle class="glow" r="92" /><circle class="glow" r="58" />
        <path v-if="body.moon" d="M10-30A30 30 0 1 0 30 10 24 24 0 1 1 10-30z" /><circle v-else r="32" />
      </g>
      <!-- The land repeats to both sides, for wide screens. -->
      <g v-for="dx in [-1200, 1200, 0]" :key="dx" :transform="`translate(${dx})`">
        <g class="clouds">
          <path d="M150 150q4-26 32-24 12-24 40-16 26-8 34 16 26 0 28 24z" /><path d="M850 110q4-22 28-20 12-20 36-13 22-6 30 13 22 0 24 20z" /><path d="M420 92q3-16 20-15 9-15 27-10 16-4 22 10 16 0 18 15z" />
        </g>
        <path class="far" d="M-1 420 90 340 170 410 270 290 360 400 470 330 600 430 730 330 840 400 950 280 1060 400 1130 350 1201 420V600H-1z" />
        <path class="snow soft" d="M270 290 238 328l16-5 12 15 16-17 20 9zM950 280 912 326l20-7 14 18 18-20 22 10zM90 340 68 361l14-3 8 11 12-12 12 5zM730 330 704 354l16-4 10 12 12-13 14 6z" />
        <path class="hill" d="M-1 548Q160 500 330 536T640 540 960 532 1201 548V700H-1z" />
      </g>
      <!-- The mountain: planes of light and shade, as if folded from paper -->
      <g transform="translate(90 14)">
      <g class="mountain">
        <path class="mid" d="M300 560 372 430 420 372 452 388 500 300 536 264 600 158 648 232 690 268 742 356 786 340 838 430 912 560z" />
        <path class="light" d="M600 158 536 264 560 330 520 420 548 560H430L452 470 424 430 452 388 500 300 536 264z" />
        <path class="light" d="M786 340 742 410 760 470 730 560H800L796 470 812 420z" />
        <path class="dark" d="M600 158 648 232 690 268 742 356 716 420 740 560H640L668 470 630 400 652 320 612 258z" />
        <path class="dark" d="M420 372 436 430 404 500 420 560H352L380 480z" />
        <path class="snow" d="M600 158 536 264l28-10 12 34 26-40 22 44 16-38 26 30 12-40 12 24-42-36zM786 340l-28 38 18-6 8 20 14-20 20 12zM420 372l-24 29 16-4 8 16 10-16 14 8z" />
      </g>
      <path class="trail" d="M452 556 486 512 572 470 512 412 604 366 556 306 590 244 600 168" />
      <g v-if="lit.every(Boolean)" class="flag"><path class="pole" d="M600 160v-44" /><path d="M601 117l32 10-32 12z" /></g>
      <g v-for="([x, y], i) in LANTERNS" :key="i" class="lantern" :class="{ lit: lit[i] }" :transform="`translate(${x} ${y})`">
        <circle class="halo" r="34" /><path class="frame" d="M-7-4h14v17h-14zM-9-6h18l-4-6h-10zM-4-12a4 4 0 0 1 8 0" /><path class="fire" d="M-4-1h8v11h-8z" />
      </g>
      </g>
      <g v-for="dx in [-1200, 1200, 0]" :key="dx" :transform="`translate(${dx})`">
        <g class="pines"><path v-for="[x, k] in pines" :key="x" :transform="`translate(${x} 552) scale(${k})`" :d="PINE" /></g>
        <path class="ground" d="M-1 566Q300 544 600 558T1201 566V701H-1z" />
      </g>
      <g class="cabin" transform="translate(742 574)">
        <path class="smoke" d="M58-66q-10-12 0-22t2-22" /><path class="wall" d="M0 0V-34H78V0z" /><path class="chimney" d="M52-66h11v22h-11z" />
        <path class="roof" d="M-10-32 20-60H62L88-32z" /><path class="snow" d="M-10-32 20-60H62L88-32l-9-3-9 5-11-5-10 5-12-5-11 5-11-5-10 5-9-5z" />
        <path class="door" d="M33 0v-22h13V0z" /><path class="window" d="M10-24h14v12H10zM55-24h14v12H55z" />
      </g>
      <g class="pines front"><path v-for="[x, y, k] in front" :key="x" :transform="`translate(${x} ${y}) scale(${k})`" :d="PINE" /></g>
      <path class="rock" d="M590 604l8-10 14-3 9 13zM806 616l7-8 12-2 8 10z" />
    </svg>
  </div>
</template>
