<script setup lang="ts">
import { computed } from 'vue'
import { decisions, record } from '../lib/fpl'
import { t } from '../lib/i18n'
import FplSure from './FplSure.vue'
import Icon from './Icon.vue'
import { dec, nameOf, signed } from './useFpl'

const text = computed(() => t.value.fantasy), r = computed(() => record.value)
const bars = computed(() => r.value ? [[text.value.best30, r.value.best], [text.value.form30, r.value.form], [text.value.regular, r.value.regular]] as [string, number][] : [])
const most = computed(() => Math.max(5, ...bars.value.map(b => b[1])))
const ours = computed(() => r.value!.captains.reduce((n, c) => n + c.points, 0) / r.value!.captains.length)
</script>

<template>
  <main class="page">
    <header class="period"><a href="#/fantasy" class="back" :aria-label="text.week"><Icon name="back" /></a><h1>{{ text.howGood }}</h1></header>
    <slot />
    <p v-if="!r" class="lead">{{ text.tooEarly }}</p>
    <template v-else>
      <p class="lead">{{ text.recordLead(r.from, r.to) }}</p>
      <section><h2>{{ text.perPlayer }}</h2>
        <ul class="parts proof"><li v-for="([name, n], i) in bars" :key="name" :class="{ ours: !i }"><span>{{ name }}</span><b>{{ dec(n) }}</b><span class="bar" :style="{ '--percent': `${n / most * 100}%` }" /></li></ul>
      </section>
      <section><h2>{{ text.howOften }}</h2><p class="lead">{{ text.howOftenLead }}</p>
        <ul class="past two"><li v-for="(x, n) in r.right" :key="n"><span>{{ text.gaps[n] }}<small>{{ text.gapSizes[n] }}</small></span><span><FplSure :of="Math.round(x * 10)" />{{ text.ofTen(Math.round(x * 10)) }}</span></li></ul>
      </section>
      <section><h2>{{ text.captains }}</h2><p class="lead">{{ text.captainsLead(dec(ours), nameOf(r.favourite.id), dec(r.favourite.points)) }} {{ ours - r.favourite.points < 1 ? text.captainsNo : '' }}</p>
        <ul class="past"><li v-for="c in [...r.captains].reverse().slice(0, 8)" :key="c.gw"><span class="gw">{{ text.gw(c.gw) }}</span><span>{{ nameOf(c.id) }}</span><b>{{ c.points }}</b></li></ul>
      </section>
    </template>
    <section><h2>{{ text.yourOwn }}</h2>
      <p v-if="!decisions.length" class="lead">{{ text.yourOwnLead }}</p>
      <template v-for="d in decisions" :key="d.gw">
        <h3 class="ask">{{ text.gameweek(d.gw) }}</h3>
        <ul class="past two">
          <li v-for="m in d.moves" :key="m.out"><span>{{ text.move(nameOf(m.out), nameOf(m.in)) }}<small>{{ m.did ? text.did : text.didNot }}</small></span><b>{{ signed(m.points) }}</b></li>
          <li v-if="d.captain && d.captain.id !== d.captain.was"><span>{{ text.newCaptain(nameOf(d.captain.id)) }}<small>{{ d.captain.did ? text.did : text.didNot }}</small></span><b>{{ signed(d.captain.points) }}</b></li>
          <li v-if="!d.moves.length && (!d.captain || d.captain.id === d.captain.was)"><span>{{ text.nothing }}</span></li>
        </ul>
      </template>
    </section>
  </main>
</template>
