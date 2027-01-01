<script setup lang="ts">
// Why, and how sure. The button records that it was done in FPL.
import { computed, ref } from 'vue'
import { addMove, fpl, points, setCaptain, setChip, squad, swapPlayers } from '../lib/fpl'
import { moveFor, type Advice } from '../lib/fplAdvice'
import { t } from '../lib/i18n'
import FplCompare from './FplCompare.vue'
import FplPerson from './FplPerson.vue'
import FplSure from './FplSure.vue'
import Icon from './Icon.vue'
import Sheet from './Sheet.vue'
import { adviceTitle, dec, inFive, matchText, nameOf, player, pointsAt, reasonText, sayTeamPoints, signed, sureness } from './useFpl'

const { advice } = defineProps<{ advice: Advice }>()
const emit = defineEmits<{ close: [] }>()
/** Another choice than the one advised. */
const other = ref<number>()
const now = computed((): Advice => advice.kind === 'move' && other.value
  ? { ...moveFor(fpl.value.league!, points.value!, squad.value!, advice.out, other.value), others: [advice.in, ...advice.others].filter(id => id !== other.value) } : advice)
const top = computed(() => squad.value!.order.slice(0, 11).sort((a, b) => pointsAt(b) - pointsAt(a)).slice(0, 4))
const sure = computed(() => { const a = now.value; return a.kind === 'move' ? sureness(a.gap) : a.kind === 'chip' ? undefined : sureness(a.gain) })
function save(f: () => () => void) { const undo = f(); emit('close'); sayTeamPoints(undo) }
</script>

<template>
  <Sheet :title="adviceTitle(now)" @close="emit('close')">
    <template v-if="now.kind === 'move'">
      <FplCompare :a="now.out" :b="now.in" :labels="[t.fantasy.sell, t.fantasy.buy]">
        <ul class="reasons">
          <li v-for="(r, n) in now.reasons" :key="n"><Icon name="check" /><span>{{ reasonText(r) }}</span></li>
          <li v-for="(r, n) in now.against" :key="`a${n}`" class="against"><Icon name="minus" /><span>{{ reasonText(r) }}</span></li>
        </ul>
        <ul class="facts"><li><span>{{ t.fantasy.teamScores }}</span><b>{{ t.fantasy.gainNow(signed(now.now)) }}<br>{{ t.fantasy.gainLater(signed(now.later)) }}</b></li></ul>
        <p class="how-sure"><FplSure :of="sure!" />{{ t.fantasy.sure(sure!) }}</p>
        <h3>{{ t.fantasy.sideBySide }}</h3>
      </FplCompare>
      <ul class="facts"><li><span>{{ t.fantasy.bankAfter }}</span><b>{{ t.fantasy.price(now.bank) }}</b></li></ul>
      <section v-if="now.others.length" class="others"><h3>{{ t.fantasy.others }}</h3>
        <FplPerson v-for="id in now.others" :id="id" :key="id" :note="`${t.fantasy.price(player(id)!.price)}, ${t.fantasy.othersIn(dec(inFive(id)))}`" @click="other = id" />
      </section>
      <div class="finish"><button @click="save(() => addMove((now as { out: number }).out, (now as { in: number }).in))">{{ t.fantasy.madeMove }}</button></div>
    </template>

    <template v-else-if="now.kind === 'swap'">
      <FplCompare :a="now.out" :b="now.in" :labels="[t.fantasy.benching, t.fantasy.starting]"><p class="how-sure"><FplSure :of="sure!" />{{ t.fantasy.sure(sure!) }}</p></FplCompare>
      <div class="finish"><button @click="save(() => swapPlayers((now as { in: number }).in, (now as { out: number }).out))">{{ t.fantasy.madeSwap }}</button></div>
    </template>

    <template v-else-if="now.kind === 'captain'">
      <p class="lead">{{ t.fantasy.captainLead }}</p>
      <FplPerson v-for="id in top" :id="id" :key="id" :note="id === squad!.captain ? t.fantasy.captainNow : matchText(player(id)!.club)" :number="dec(pointsAt(id))" :aria-label="`${nameOf(id)}, ${dec(pointsAt(id))}. ${t.fantasy.choose}`" @click="save(() => setCaptain(id))" />
      <p class="how-sure"><FplSure :of="sure!" />{{ t.fantasy.sure(sure!) }}</p>
      <div class="finish"><button @click="save(() => setCaptain((now as { id: number }).id))">{{ t.fantasy.madeCaptain(nameOf(now.id)) }}</button></div>
    </template>

    <template v-else>
      <p>{{ t.fantasy.chipLead[now.chip as 'bboost'] }} {{ t.fantasy.chipLast }}</p>
      <ul class="past two">
        <li><b>{{ t.fantasy.chips[now.chip] }}</b><b>{{ signed(now.points) }}</b></li>
        <li v-if="now.other"><span><b>{{ t.fantasy.chips[now.other.chip] }}</b><small>{{ t.fantasy.chipLead[now.other.chip as 'bboost'] }}</small></span><b>{{ signed(now.other.points) }}</b></li>
      </ul>
      <p class="hint">{{ t.fantasy.chipWhy }}</p>
      <div class="finish both">
        <button @click="save(() => setChip((now as Extract<Advice, { kind: 'chip' }>).chip))">{{ t.fantasy.madeChip(t.fantasy.chips[now.chip]) }}</button>
        <button v-if="now.other" class="quiet" @click="save(() => setChip((now as Extract<Advice, { kind: 'chip' }>).other!.chip))">{{ t.fantasy.madeChip(t.fantasy.chips[now.other.chip]) }}</button>
      </div>
    </template>
  </Sheet>
</template>
