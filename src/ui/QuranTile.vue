<script setup lang="ts">
import { computed } from 'vue'
import { t } from '../lib/i18n'
import { place } from '../lib/quran'
import { partOf } from '../lib/quranMap'
import Shamsa from './Shamsa.vue'
import { placeText, todayWords } from './useQuran'

const at = computed(() => place()?.at)
const today = computed(todayWords)
</script>

<template>
  <Shamsa :at="at" :today="today" />
  <div>
    <h2>{{ t.quran.title }}</h2>
    <template v-if="at">
      <p class="name">{{ placeText(at) }}</p>
      <p class="next whole">{{ today ? today.done ? t.quran.doneToday : today.title : t.quran.partOf(partOf(at)) }}</p>
    </template>
    <p v-else>{{ t.quran.invite }}</p>
  </div>
</template>
