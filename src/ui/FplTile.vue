<script setup lang="ts">
import { computed } from 'vue'
import { advice, fpl, myNumber, next, squad } from '../lib/fpl'
import { t } from '../lib/i18n'
import FplDial from './FplDial.vue'
import { leftText, useFpl } from './useFpl'

// Nothing is loaded for people who don't play.
useFpl(() => !!myNumber.value)
const text = computed(() => t.value.fantasy)
</script>

<template>
  <FplDial />
  <div>
    <h2>{{ text.title }}</h2>
    <p v-if="!myNumber">{{ text.tileStart }}</p>
    <template v-else-if="squad && advice && next"><p>{{ leftText(next.deadline) }}</p><p class="next whole">{{ text.tileChanges(advice.worth.length) }}</p></template>
    <p v-else-if="fpl.league && !next">{{ text.tileDone }}</p>
  </div>
</template>
