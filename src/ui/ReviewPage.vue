<script setup lang="ts">
import { computed } from 'vue'
import { reviewYear } from '../lib/dates'
import { t } from '../lib/i18n'
import { AREAS } from '../lib/items'
import { getReview, QUESTIONS, saveReview } from '../lib/review'
import BackLink from './BackLink.vue'
import { now } from './state'
import ReviewHappened from './ReviewHappened.vue'
import ReviewNextYear from './ReviewNextYear.vue'
import ReviewSummary from './ReviewSummary.vue'
import TextBox from './TextBox.vue'

const { route = [] } = defineProps<{ route?: string[] }>()
const year = computed(() => /^\d{4}$/.test(route[0] ?? '') ? Number(route[0]) : reviewYear(now.value))
const steps = computed(() => t.value.reviewSteps(year.value))
const step = computed(() => Math.min(Math.max(Math.trunc(Number(route[1])) || 1, 1), steps.value.length))
const review = computed(() => getReview(year.value))
</script>

<template>
  <main class="page">
    <header class="period">
      <BackLink />
      <div class="heading">
        <h1>{{ t.inReview(year) }}</h1>
        <div class="pager">
          <a :href="`#/review/${year - 1}`">{{ year - 1 }}</a>
          <a v-if="year < now.getFullYear()" :href="`#/review/${year + 1}`">{{ year + 1 }}</a>
        </div>
      </div>
    </header>
    <p class="step-name">{{ t.stepOf(step, steps.length, steps[step - 1]!) }}</p>
    <ol class="steps">
      <li v-for="(s, i) in steps" :key="i">
        <a :href="`#/review/${year}/${i + 1}`" :class="{ past: i + 1 < step }" :aria-label="s" :title="s" :aria-current="i + 1 === step ? 'step' : undefined" />
      </li>
    </ol>

    <ReviewHappened v-if="step === 1" :year="year" />
    <section v-else-if="step === 2">
      <p class="lead">{{ t.rateLead(year) }}</p>
      <fieldset v-for="a in AREAS" :key="a" class="rate">
        <legend>{{ t.areas[a] }}</legend>
        <div>
          <label v-for="(s, i) in t.scores" :key="i">
            <input type="radio" :name="a" :aria-label="`${t.areas[a]}: ${s}`" :checked="review.ratings[a] === i + 1"
              @change="saveReview(year, { ratings: { ...review.ratings, [a]: i + 1 } })">
            <span>{{ s }}</span>
          </label>
        </div>
      </fieldset>
    </section>
    <section v-else-if="step === 3">
      <p class="lead">{{ t.questionsLead }}</p>
      <TextBox v-for="k in QUESTIONS" :key="k" :label="t.questions[k]" :model-value="review.answers[k]"
        @update:model-value="saveReview(year, { answers: { ...review.answers, [k]: $event } })" />
    </section>
    <ReviewNextYear v-else-if="step === 4" :year="year" />
    <ReviewSummary v-else :year="year" />

    <div class="stepper">
      <a v-if="step > 1" class="button quiet" :href="`#/review/${year}/${step - 1}`">{{ t.back }}</a>
      <a v-if="step < steps.length" class="button next" :href="`#/review/${year}/${step + 1}`">{{ t.nextStep(steps[step]!) }}</a>
    </div>
  </main>
</template>
