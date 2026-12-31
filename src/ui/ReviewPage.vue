<script setup lang="ts">
import { computed } from 'vue'
import { reviewYear } from '../lib/dates'
import { AREAS } from '../lib/items'
import { AREA_KEYS, getReview, QUESTIONS, saveReview, SCORES } from '../lib/review'
import { now } from './state'
import ReviewHappened from './ReviewHappened.vue'
import ReviewNextYear from './ReviewNextYear.vue'
import ReviewSummary from './ReviewSummary.vue'
import TextBox from './TextBox.vue'

const { route = [] } = defineProps<{ route?: string[] }>()
const year = computed(() => /^\d{4}$/.test(route[0] ?? '') ? Number(route[0]) : reviewYear(now.value))
const steps = computed(() => ['What happened', 'Areas of life', 'Questions', `Plan ${year.value + 1}`, 'Summary'])
const step = computed(() => Math.min(Math.max(Math.trunc(Number(route[1])) || 1, 1), steps.value.length))
const review = computed(() => getReview(year.value))
</script>

<template>
  <main class="page">
    <header class="period">
      <h1>{{ year }} in review</h1>
      <div class="pager">
        <a :href="`#/review/${year - 1}`">{{ year - 1 }}</a>
        <a v-if="year < now.getFullYear()" :href="`#/review/${year + 1}`">{{ year + 1 }}</a>
      </div>
    </header>
    <p class="step-name">Step {{ step }} of {{ steps.length }}: {{ steps[step - 1] }}</p>
    <ol class="steps">
      <li v-for="(s, i) in steps" :key="i">
        <a :href="`#/review/${year}/${i + 1}`" :class="{ past: i + 1 < step }" :aria-label="s" :title="s" :aria-current="i + 1 === step ? 'step' : undefined" />
      </li>
    </ol>

    <ReviewHappened v-if="step === 1" :year="year" />
    <section v-else-if="step === 2">
      <p class="lead">How did each part of {{ year }} go?</p>
      <fieldset v-for="a in AREA_KEYS" :key="a" class="rate">
        <legend>{{ AREAS[a] }}</legend>
        <div>
          <label v-for="(s, i) in SCORES" :key="s">
            <input type="radio" :name="a" :aria-label="`${AREAS[a]}: ${s}`" :checked="review.ratings[a] === i + 1"
              @change="saveReview(year, { ratings: { ...review.ratings, [a]: i + 1 } })">
            <span>{{ s }}</span>
          </label>
        </div>
      </fieldset>
    </section>
    <section v-else-if="step === 3">
      <p class="lead">Short answers are fine. Everything saves as you type.</p>
      <TextBox v-for="(q, k) in QUESTIONS" :key="k" :label="q" :model-value="review.answers[k]"
        @update:model-value="saveReview(year, { answers: { ...review.answers, [k]: $event } })" />
    </section>
    <ReviewNextYear v-else-if="step === 4" :year="year" />
    <ReviewSummary v-else :year="year" />

    <div class="stepper">
      <a v-if="step > 1" class="button quiet" :href="`#/review/${year}/${step - 1}`">Back</a>
      <a v-if="step < steps.length" class="button next" :href="`#/review/${year}/${step + 1}`">Next: {{ steps[step] }}</a>
    </div>
  </main>
</template>
