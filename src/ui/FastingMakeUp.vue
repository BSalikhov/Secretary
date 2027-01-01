<script setup lang="ts">
import { computed, ref } from 'vue'
import { earlierFasts, owedFasts, setEarlierFasts } from '../lib/fasting'
import { t } from '../lib/i18n'
import BackLink from './BackLink.vue'
import FastMadeSheet from './FastMadeSheet.vue'
import FastsSheet from './FastsSheet.vue'
import Icon from './Icon.vue'
import MakeUpTabs from './MakeUpTabs.vue'
import RamadanList from './RamadanList.vue'

const owed = computed(() => owedFasts())
const open = ref<'made' | 'calculator'>()
function enter(e: Event) {
  const input = e.target as HTMLInputElement
  setEarlierFasts(Number(input.value))
  input.value = String(earlierFasts())
}
</script>

<template>
  <main class="page">
    <header class="period">
      <BackLink />
      <h1>{{ t.prayer.makeUp }}</h1>
    </header>
    <MakeUpTabs page="fasts" />
    <p class="none">{{ owed ? t.fasting.owed(owed) : t.fasting.nothingOwed }}</p>
    <p class="lead">{{ t.fasting.owedLead }}</p>
    <button v-if="owed" class="wide-button" @click="open = 'made'">{{ t.fasting.madeOne }}</button>
    <button class="calculate" @click="open = 'calculator'"><Icon name="calculator" /><span><b>{{ t.calc.title }}</b><small>{{ t.fasting.calcLead }}</small></span></button>
    <RamadanList />
    <section>
      <div class="number">
        <label for="fasts-before">{{ t.fasting.before }}</label>
        <input id="fasts-before" type="number" inputmode="numeric" min="0" :value="earlierFasts()" @change="enter">
        <small>{{ t.fasting.beforeLead }}</small>
      </div>
    </section>
    <FastMadeSheet v-if="open === 'made'" @close="open = undefined" />
    <FastsSheet v-if="open === 'calculator'" @close="open = undefined" />
  </main>
</template>
