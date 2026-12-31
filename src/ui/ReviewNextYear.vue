<script setup lang="ts">
import { computed } from 'vue'
import { t } from '../lib/i18n'
import { addItem, AREAS, noteText, setNote, visible, type Item } from '../lib/items'
import { getReview } from '../lib/review'
import AddItem from './AddItem.vue'
import { all, now } from './state'
import EditEntry from './EditEntry.vue'
import ItemList from './ItemList.vue'
import TextBox from './TextBox.vue'

const { year } = defineProps<{ year: number }>()
const next = computed(() => String(year + 1))
const january = computed(() => `${next.value}-01`)
const intention = computed({
  get: () => noteText(`intention:${next.value}`),
  set: text => setNote(`intention:${next.value}`, text),
})
const low = computed(() => {
  const { ratings } = getReview(year)
  const names = AREAS.filter(a => (ratings[a] ?? 5) <= 2).map(a => t.value.areas[a])
  return names.length ? `${t.value.lowScores(names)} ` : ''
})
const goals = computed(() => visible(all.value, 'year', next.value, now.value).filter(i => i.state === 'open'))
const steps = (g: Item) => all.value.filter(s => s.parentId === g.id && s.period === january.value && s.state !== 'dropped')
const addStep = (g: Item, title: string) =>
  addItem({ title, horizon: 'month', period: january.value, parentId: g.id, area: g.area })
</script>

<template>
  <section>
    <TextBox v-model="intention" :label="t.intention(next)" :hint="t.intentionHint" />
  </section>
  <section>
    <h2>{{ t.goalsFor(next) }}</h2>
    <p class="lead">{{ low }}{{ t.goalsLead }}</p>
    <ItemList horizon="year" :period="next" />
  </section>
  <section v-if="goals.length">
    <h2>{{ t.firstSteps }}</h2>
    <p class="lead">{{ t.firstStepsLead }}</p>
    <div v-for="g in goals" :key="g.id" class="first">
      <h3>{{ g.title }}</h3>
      <ul class="plain"><li v-for="s in steps(g)" :key="s.id"><EditEntry :item="s" /></li></ul>
      <AddItem :label="t.firstStepFor(g.title)" @add="title => addStep(g, title)" />
    </div>
  </section>
</template>
