<script setup lang="ts">
import { computed, ref } from 'vue'
import { rangeOf } from '../lib/dates'
import { fastsIn, recordedRamadans } from '../lib/fasting'
import { t } from '../lib/i18n'
import Icon from './Icon.vue'
import RamadanSheet from './RamadanSheet.vue'

const list = computed(() => recordedRamadans().map(r => ({ ...r, first: rangeOf('day', r.start)[0], last: rangeOf('day', r.end)[0], missed: fastsIn(r.year).missed })))
const open = ref<number>()
</script>

<template>
  <section v-if="list.length">
    <h2>{{ t.fasting.ramadans }}</h2>
    <p class="lead">{{ t.fasting.ramadansLead }}</p>
    <ul class="plain">
      <li v-for="r in list" :key="r.year">
        <button class="entry" @click="open = r.year"><Icon name="edit" />{{ t.fasting.ramadanOf(r.first.getFullYear()) }}{{ ' ' }}<small>{{ t.range(r.first, r.last) }}</small>{{ ' ' }}<small>{{ t.fasting.missedCount(r.missed) }}</small></button>
      </li>
    </ul>
    <RamadanSheet v-if="open" :year="open" @close="open = undefined" />
  </section>
</template>
