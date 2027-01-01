<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { addMove, advice, done, fpl, keepAdvice, next, removeMove, setCaptain, setChip, squad, swapPlayers, team } from '../lib/fpl'
import type { Advice } from '../lib/fplAdvice'
import { t } from '../lib/i18n'
import { checkReminders, footballState } from '../lib/reminders'
import BackLink from './BackLink.vue'
import FplAddMove from './FplAddMove.vue'
import FplAdviceSheet from './FplAdviceSheet.vue'
import FplDial from './FplDial.vue'
import FplPitch from './FplPitch.vue'
import FplPlayerSheet from './FplPlayerSheet.vue'
import Icon from './Icon.vue'
import { showToast } from './state'
import { adviceTitle, dayAndTime, dec, leftText, nameOf, pointsAt, reasonText, sayTeamPoints, signed, teamPoints } from './useFpl'

const emit = defineEmits<{ compare: [id: number] }>()
const shown = ref<Advice>(), adding = ref(false), looking = ref<number>()
const text = computed(() => t.value.fantasy)
void checkReminders()
watch(advice, keepAdvice, { immediate: true })

const why = (a: Advice) => a.kind === 'move' ? reasonText(a.reasons[0]!)
  : a.kind === 'chip' ? text.value.chipWhy
  : a.kind === 'swap' ? text.value.swapWhy(dec(pointsAt(a.in)), dec(pointsAt(a.out)))
  : text.value.captainWhy(dec(pointsAt(a.id)), ...a.next ? [nameOf(a.next), dec(pointsAt(a.next))] : [])
const gain = (a: Advice) => a.kind === 'move' ? [text.value.gainNow(signed(a.now)), text.value.gainLater(signed(a.later)), ...a.paid ? [text.value.costs] : []].join(', ')
  : a.kind === 'chip' ? text.value.gainChip(signed(a.points)) : ''
/** The same as the button in its sheet. */
function make(a: Advice) {
  sayTeamPoints(a.kind === 'move' ? addMove(a.out, a.in) : a.kind === 'swap' ? swapPlayers(a.in, a.out) : a.kind === 'chip' ? setChip(a.chip) : setCaptain(a.id))
}
const lists = computed(() => {
  // A captain who was chosen here is in the list of what is done.
  const chosen = done.value.choice.captain, a = advice.value!, open = (l: Advice[]) => l.filter(x => x.kind !== 'captain' || x.id !== chosen)
  return [
    { key: 'worth', title: text.value.worth, lead: text.value.worthLead(squad.value!.free), list: open(a.worth) },
    { key: 'close', title: text.value.close, lead: text.value.closeLead, list: open(a.close) },
    { key: 'fine', title: text.value.fine, lead: '', list: open(a.fine) },
  ].filter(l => l.list.length)
})
const made = computed(() => {
  const { moves, choice } = done.value, chip = choice.chip, captain = choice.captain
  return [
    ...moves.map(m => ({ key: `m${m.out}`, name: text.value.move(nameOf(m.out), nameOf(m.in)), back: () => removeMove(m.out) })),
    ...(choice.swaps ?? []).map(([a, b]) => ({ key: `s${a}-${b}`, name: text.value.swap(nameOf(a), nameOf(b)), back: () => swapPlayers(a, b) })),
    ...captain ? [{ key: 'c', name: text.value.madeCaptain(nameOf(captain)), back: () => setCaptain(undefined) }] : [],
    ...chip ? [{ key: 'chip', name: text.value.madeChip(text.value.chips[chip]), back: () => setChip(undefined) }] : [],
  ]
})
const undo = (m: { back: () => () => void }) => showToast(text.value.undone, m.back())
const lastDeadline = computed(() => { const gw = team.value!.rows.at(-1)!.gw, d = new Date(fpl.value.league!.gameweeks.find(g => g.id === gw)?.deadline ?? 0); return t.value.dayMonth(d) })
const early = computed(() => Object.keys(fpl.value.league!.weeks).length < 4)
const keyOfAdvice = (a: Advice) => `${a.kind}${'out' in a ? a.out : 'id' in a ? a.id : ''}`
</script>

<template>
  <main class="today full">
    <header class="sky week-sky">
      <div class="title"><BackLink /><h1>{{ text.gameweek(next!.id) }}</h1>
        <a href="#/fantasy/reminder" class="bell" :class="{ on: footballState === 'on' }" :aria-label="text.remind.title"><Icon name="bell" /></a>
      </div>
      <div class="hub">
        <FplDial />
        <dl>
          <div><dt>{{ text.deadline }}</dt><dd>{{ dayAndTime(next!.deadline) }}<small>{{ leftText(next!.deadline) }}</small></dd></div>
          <div><dt>{{ text.teamScores }}</dt><dd>{{ text.points(teamPoints()) }}</dd></div>
        </dl>
      </div>
      <FplPitch class="only-wide" @open="looking = $event" />
    </header>
    <div class="lists">
      <slot />
      <p v-if="early" class="news">{{ text.early }}</p>
      <section v-if="!advice!.worth.length && !made.length">
        <h2>{{ text.nothing }}</h2><p class="lead">{{ text.nothingLead(squad!.free, fpl.league!.freeMax) }}</p>
      </section>
      <section v-for="l in lists" :key="l.key">
        <h2>{{ l.title }}</h2><p v-if="l.lead" class="lead">{{ l.lead }}</p>
        <ul class="items advice">
          <li v-for="a in l.list" :key="keyOfAdvice(a)" class="item"><div class="row">
            <label class="tick-area"><input type="checkbox" :checked="false" :aria-label="text.isDone(adviceTitle(a))" @change="make(a)"></label>
            <button class="open" @click="shown = a"><Icon name="next" /><span class="title">{{ adviceTitle(a) }}</span> <span class="why">{{ why(a) }}</span> <span v-if="gain(a)" class="worth">{{ gain(a) }}</span></button>
          </div></li>
        </ul>
      </section>
      <section v-if="made.length">
        <h2>{{ text.made }}</h2><p class="lead">{{ text.madeLead }}</p>
        <ul class="items advice">
          <li v-for="m in made" :key="m.key" class="item"><div class="row">
            <label class="tick-area made"><input type="checkbox" checked :aria-label="text.isDone(m.name)" @change="undo(m)"><span>{{ m.name }}</span></label>
          </div></li>
        </ul>
      </section>
      <div class="asof">
        <h3>{{ text.still }}</h3><small>{{ text.stillLead(lastDeadline) }}</small>
        <div class="actions"><button class="quiet" @click="adding = true">{{ text.addMove }}</button><a class="button" href="https://fantasy.premierleague.com/transfers" target="_blank" rel="noopener">{{ text.openFpl }}</a></div>
      </div>
      <a class="more" href="#/fantasy/record">{{ text.howGood }}<Icon name="next" /></a>
    </div>
    <FplAdviceSheet v-if="shown" :advice="shown" @close="shown = undefined" />
    <FplAddMove v-if="adding" @close="adding = false" />
    <FplPlayerSheet v-if="looking" :id="looking" @close="looking = undefined" @compare="emit('compare', $event)" />
  </main>
</template>
