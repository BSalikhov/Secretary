<script setup lang="ts">
import { computed, ref, useId } from 'vue'
import { fpl, squad } from '../lib/fpl'
import { t } from '../lib/i18n'
import BackLink from './BackLink.vue'
import FplCompare from './FplCompare.vue'
import FplPerson from './FplPerson.vue'
import FplPlayerSheet from './FplPlayerSheet.vue'
import Sheet from './Sheet.vue'
import { inFive, matchText, nameOf } from './useFpl'

const { first } = defineProps<{ first?: number }>()
const SHOWN = 40
const text = ref(''), pos = ref(0), ticked = ref<number[]>(first ? [first] : []), comparing = ref(false), looking = ref<number>(), name = useId()
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
/** Everyone who can be expected to play, best first. */
const all = computed(() => Object.values(fpl.value.league!.players).filter(p => p.status !== 'u').map(p => ({ p, points: inFive(p.id), key: plain(p.name) })).sort((a, b) => b.points - a.points))
const found = computed(() => { const q = plain(text.value.trim()); return all.value.filter(({ p, key }) => (!pos.value || p.pos === pos.value) && key.includes(q)).slice(0, SHOWN) })
function tick(id: number) { ticked.value = ticked.value.includes(id) ? ticked.value.filter(x => x !== id) : [...ticked.value, id].slice(-2) }
function compareWith(id: number) { looking.value = undefined; ticked.value = [id] }
</script>

<template>
  <main class="page">
    <div class="title"><BackLink /><h1>{{ t.fantasy.players }}</h1></div>
    <slot />
    <div class="find">
      <input v-model="text" type="search" :placeholder="t.fantasy.search" :aria-label="t.fantasy.search" autocomplete="off">
      <div class="rate"><div><label v-for="(p, n) in [t.fantasy.all, ...t.fantasy.positions]" :key="n"><input v-model="pos" type="radio" :name="name" :value="n"><span>{{ p }}</span></label></div></div>
    </div>
    <small>{{ t.fantasy.tickTwo }}</small>
    <div v-if="found.length" class="column"><span>{{ t.fantasy.player }}</span><span>{{ t.fantasy.inFive }}</span></div>
    <ul>
      <li v-for="{ p, points } in found" :key="p.id" class="choose">
        <label><input type="checkbox" :checked="ticked.includes(p.id)" :aria-label="t.fantasy.compareOne(p.name)" @change="tick(p.id)"></label>
        <FplPerson :id="p.id" :number="String(Math.round(points))" :note="[t.fantasy.price(p.price), matchText(p.club), ...squad?.order.includes(p.id) ? [t.fantasy.yours] : []].join(', ')" @click="looking = p.id" />
      </li>
    </ul>
    <p v-if="!found.length" class="hint">{{ t.fantasy.nobody }}</p>
    <p v-else-if="found.length === SHOWN" class="hint"><small>{{ t.fantasy.more40 }}</small></p>
    <div v-if="ticked.length" class="tray">
      <button :disabled="ticked.length < 2" @click="comparing = true">{{ ticked.length < 2 ? t.fantasy.tickMore(nameOf(ticked[0]!)) : t.fantasy.compareTwo(nameOf(ticked[0]!), nameOf(ticked[1]!)) }}</button>
    </div>
    <Sheet v-if="comparing" :title="t.fantasy.compareTitle" @close="comparing = false"><FplCompare :a="ticked[0]!" :b="ticked[1]!" /></Sheet>
    <FplPlayerSheet v-if="looking" :id="looking" @close="looking = undefined" @compare="compareWith" />
  </main>
</template>
