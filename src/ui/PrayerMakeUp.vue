<script setup lang="ts">
import { computed, ref } from 'vue'
import { rangeOf } from '../lib/dates'
import { t } from '../lib/i18n'
import { earlier, made, makeUpOne, owed, periods, setEarlier, type Period } from '../lib/makeup'
import { PRAYERS, type Prayer } from '../lib/prayer'
import BackLink from './BackLink.vue'
import Icon from './Icon.vue'
import MakeUpTabs from './MakeUpTabs.vue'
import PeriodSheet from './PeriodSheet.vue'
import { showToast } from './state'

const counts = computed(() => owed())
const list = computed(() => PRAYERS.filter(p => counts.value[p]))
const total = computed(() => PRAYERS.reduce((n, p) => n + counts.value[p], 0))
const added = computed(() => periods())
const madeUp = computed(() => { const m = made(); return PRAYERS.reduce((n, p) => n + m[p], 0) })
/** The period to change, or true for a new one. */
const open = ref<Period | true>()

const makeUp = (p: Prayer) => showToast(t.value.prayer.madeUp(t.value.prayer.names[p]), makeUpOne(p))
function enter(p: Prayer, e: Event) {
  const input = e.target as HTMLInputElement
  setEarlier(p, Number(input.value))
  input.value = String(earlier(p))
}
const dates = (p: Period) => t.value.range(rangeOf('day', p.from)[0], rangeOf('day', p.to)[0])
const details = (p: Period & { total: number }) => [
  t.value.prayer.calc.total(p.total),
  ...p.prayers.length < 5 ? [p.prayers.map(x => t.value.prayer.names[x]).join(', ')] : [],
  ...p.share < 100 ? [t.value.prayer.calc.shares[p.share]!.toLowerCase()] : [],
].join('; ')
</script>

<template>
  <main class="page">
    <header class="period">
      <BackLink />
      <h1>{{ t.prayer.makeUp }}</h1>
    </header>
    <MakeUpTabs page="prayers" />
    <p class="none">{{ total ? t.prayer.owedTotal(total) : t.prayer.nothingOwed }}</p>
    <p class="lead">{{ t.prayer.owedLead }}</p>
    <ul class="plain owed">
      <li v-for="p in list" :key="p">
        <span><b>{{ t.prayer.names[p] }}</b><small>{{ t.prayer.left(counts[p]) }}</small></span>
        <button :aria-label="t.prayer.madeOneOf(t.prayer.names[p])" @click="makeUp(p)">{{ t.prayer.madeOne }}</button>
      </li>
    </ul>
    <button class="calculate" @click="open = true"><Icon name="calculator" /><span><b>{{ t.calc.title }}</b><small>{{ t.prayer.calc.lead }}</small></span></button>
    <section v-if="added.length">
      <h2>{{ t.prayer.calc.periods }}</h2>
      <p v-if="madeUp" class="lead">{{ t.prayer.calc.madeUp(madeUp) }}</p>
      <ul class="plain">
        <li v-for="p in added" :key="p.id"><button class="entry" @click="open = p"><Icon name="edit" />{{ dates(p) }}{{ ' ' }}<small>{{ details(p) }}</small></button></li>
      </ul>
    </section>
    <section>
      <h2>{{ t.prayer.before }}</h2>
      <p class="lead">{{ t.prayer.beforeLead }}</p>
      <div class="before">
        <label v-for="p in PRAYERS" :key="p">{{ t.prayer.names[p] }}
          <input type="number" inputmode="numeric" min="0" :value="earlier(p)" @change="enter(p, $event)">
        </label>
      </div>
    </section>
    <PeriodSheet v-if="open" :period="open === true ? undefined : open" @close="open = undefined" />
  </main>
</template>
