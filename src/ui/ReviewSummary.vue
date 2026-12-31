<script setup lang="ts">
import { computed, ref } from 'vue'
import { asText, getReview, saveReview, summarise } from '../lib/review'
import { all, now, showToast } from './state'

const { year } = defineProps<{ year: number }>()
const blocks = computed(() => summarise(year, all.value, now.value))
const text = computed(() => asText(year, blocks.value))
const byHand = ref(false)

async function copy() {
  try {
    await navigator.clipboard.writeText(text.value)
    showToast('Summary copied')
  } catch { byHand.value = true }
}
function finish() {
  saveReview(year, { finished: true })
  showToast(`${year} review finished`)
}
</script>

<template>
  <p v-if="!blocks.length" class="lead">Nothing here yet. Start with <a :href="`#/review/${year}/1`">what happened</a>.</p>
  <section v-else class="summary">
    <div v-for="b in blocks" :key="b.title">
      <h2>{{ b.title }}</h2>
      <ul v-if="b.lines.length > 1"><li v-for="(l, i) in b.lines" :key="i">{{ l }}</li></ul>
      <p v-else>{{ b.lines[0] }}</p>
    </div>
    <textarea v-if="byHand" class="copy" aria-label="Summary text to copy" readonly rows="8" :value="text" />
    <div class="actions">
      <a v-if="getReview(year).finished" class="button" :href="`#/plan/year/${year + 1}`">Open {{ year + 1 }}</a>
      <button v-else @click="finish">Finish {{ year }} review</button>
      <button class="quiet" @click="copy">Copy summary</button>
    </div>
  </section>
</template>
