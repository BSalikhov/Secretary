<script setup lang="ts">
import { computed, ref } from 'vue'
import { fpl, next, setFree, squad, team } from '../lib/fpl'
import { chipsLeft } from '../lib/fplTeam'
import { t } from '../lib/i18n'
import BackLink from './BackLink.vue'
import FplPerson from './FplPerson.vue'
import FplPitch from './FplPitch.vue'
import FplPlayerSheet from './FplPlayerSheet.vue'
import { player, reasonText } from './useFpl'
import { problemOf } from './useLevel'

const emit = defineEmits<{ compare: [id: number] }>()
const looking = ref<number>()
// A goalkeeper on the bench is there to be cheap.
const watch = computed(() => squad.value!.order.filter((id, n) => n < 11 || player(id)?.pos !== 1).flatMap(id => { const p = problemOf(id); return p ? [{ id, note: reasonText(p) }] : [] }))
const worth = computed(() => squad.value!.bank + squad.value!.order.reduce((n, id) => n + (squad.value!.sell[id] ?? 0), 0))
const chips = computed(() => chipsLeft(fpl.value.league!, team.value!, next.value!.id).filter(c => c.name !== squad.value!.chip))
</script>

<template>
  <main class="today full">
    <header class="sky week-sky">
      <div class="title"><BackLink /><h1>{{ t.fantasy.team }}</h1></div>
      <FplPitch @open="looking = $event" />
      <p class="key">{{ t.fantasy.ringKey }}</p>
    </header>
    <div class="lists">
      <slot />
      <section>
        <h2>{{ t.fantasy.watch }}</h2>
        <FplPerson v-for="w in watch" :id="w.id" :key="w.id" :note="w.note" @click="looking = w.id" />
        <p v-if="!watch.length" class="lead">{{ t.fantasy.allFine }}</p>
      </section>
      <section>
        <h2>{{ t.fantasy.money }}</h2>
        <ul class="facts">
          <li><span>{{ t.fantasy.bank }}</span><b>{{ t.fantasy.price(squad!.bank) }}</b></li>
          <li><span>{{ t.fantasy.value }}</span><b>{{ t.fantasy.price(worth) }}</b></li>
          <li><span>{{ t.fantasy.freeTransfers }}</span><span class="nudge"><button class="quiet" :aria-label="t.fantasy.fewer" :disabled="squad!.free < 1" @click="setFree(squad!.free - 1)">−</button><output>{{ squad!.free }}</output><button class="quiet" :aria-label="t.fantasy.more" :disabled="squad!.free >= fpl.league!.freeMax" @click="setFree(squad!.free + 1)">+</button></span></li>
          <li><span>{{ t.fantasy.chipsLeft }}</span><b><template v-if="!chips.length">{{ t.fantasy.noChips }}</template><small v-for="c in chips" :key="c.name">{{ t.fantasy.chips[c.name] }}, {{ t.fantasy.untilGw(c.to) }}</small></b></li>
        </ul>
        <p class="hint"><small>{{ t.fantasy.halfRise }}</small></p>
        <a class="button quiet fill" href="#/fantasy/start">{{ t.fantasy.otherTeam }}</a>
      </section>
    </div>
    <FplPlayerSheet v-if="looking" :id="looking" @close="looking = undefined" @compare="emit('compare', $event)" />
  </main>
</template>
