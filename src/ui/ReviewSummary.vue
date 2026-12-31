<script setup lang="ts">
import { computed, ref } from 'vue'
import { t } from '../lib/i18n'
import { asText, getReview, saveReview, summarise } from '../lib/review'
import { all, now, showToast } from './state'

const { year } = defineProps<{ year: number }>()
const blocks = computed(() => summarise(year, all.value, now.value))
const text = computed(() => asText(year, blocks.value))
const byHand = ref(false)

async function copy() {
  try {
    await navigator.clipboard.writeText(text.value)
    showToast(t.value.summaryCopied)
  } catch { byHand.value = true }
}
function finish() {
  saveReview(year, { finished: true })
  showToast(t.value.reviewFinished(year))
}
</script>

<template>
  <p v-if="!blocks.length" class="lead">{{ t.summaryEmpty[0] }} <a :href="`#/review/${year}/1`">{{ t.summaryEmpty[1] }}</a>{{ t.summaryEmpty[2] }}</p>
  <section v-else class="summary">
    <div v-for="b in blocks" :key="b.title">
      <h2>{{ b.title }}</h2>
      <ul v-if="b.lines.length > 1"><li v-for="(l, i) in b.lines" :key="i">{{ l }}</li></ul>
      <p v-else>{{ b.lines[0] }}</p>
    </div>
    <textarea v-if="byHand" class="copy" :aria-label="t.summaryText" readonly rows="8" :value="text" />
    <div class="actions">
      <a v-if="getReview(year).finished" class="button" :href="`#/plan/year/${year + 1}`">{{ t.openYear(year + 1) }}</a>
      <button v-else @click="finish">{{ t.finishReview(year) }}</button>
      <button class="quiet" @click="copy">{{ t.copySummary }}</button>
    </div>
  </section>
</template>
