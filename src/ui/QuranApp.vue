<script setup lang="ts">
import { computed } from 'vue'
import { t } from '../lib/i18n'
import { COUNTS, PARTS, verseAt } from '../lib/quranMap'
import { findVerse } from '../lib/quran'
import { syncStatus } from '../lib/sync'
import Icon from './Icon.vue'
import QuranHome from './QuranHome.vue'
import QuranPlan from './QuranPlan.vue'
import QuranReader from './QuranReader.vue'
import QuranSaved from './QuranSaved.vue'
import { route } from './state'

const page = computed(() => route.value[1] ?? '')
/** What to read: #/quran/surah/2/142 or #/quran/part/2/2:142. */
const reading = computed(() => {
  const [, by, id, verse] = route.value, n = Number(id)
  if (by !== 'surah' && by !== 'part' || !Number.isInteger(n) || n < 1 || n > (by === 'surah' ? COUNTS : PARTS).length) return undefined
  const number = Number(verse)
  return { by, n, at: by === 'part' ? findVerse(verse ?? '') : number >= 1 && number <= COUNTS[n - 1]! ? verseAt(n, number) : undefined } as const
})
const current = (p: string) => (['saved', 'plan'].includes(page.value) ? page.value : '') === p ? 'page' : undefined
</script>

<template>
  <div class="frame">
    <nav class="main" :aria-label="t.quran.title">
      <a href="#/" class="only-wide"><Icon name="home" />{{ t.home }}<span v-if="syncStatus.error" class="dot" role="img" :aria-label="t.syncProblem" /></a>
      <a href="#/quran" :aria-current="current('')"><Icon name="book" />{{ t.quran.read }}</a>
      <a href="#/quran/saved" :aria-current="current('saved')"><Icon name="ribbon" />{{ t.quran.saved }}</a>
      <a href="#/quran/plan" :aria-current="current('plan')"><Icon name="plan" />{{ t.quran.plan }}</a>
    </nav>
    <div class="content">
      <QuranReader v-if="reading" v-bind="reading" :key="route.join('/')" />
      <QuranSaved v-else-if="page === 'saved'" />
      <QuranPlan v-else-if="page === 'plan'" />
      <QuranHome v-else />
    </div>
  </div>
</template>
