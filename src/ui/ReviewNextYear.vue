<script setup lang="ts">
import { computed } from 'vue'
import { addItem, AREAS, noteText, setNote, visible, type Item } from '../lib/items'
import { AREA_KEYS, getReview } from '../lib/review'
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
  const names = AREA_KEYS.filter(a => (ratings[a] ?? 5) <= 2).map(a => AREAS[a])
  return names.length ? `You scored ${new Intl.ListFormat('en-GB').format(names)} low. ` : ''
})
const goals = computed(() => visible(all.value, 'year', next.value, now.value).filter(i => i.state === 'open'))
const steps = (g: Item) => all.value.filter(s => s.parentId === g.id && s.period === january.value && s.state !== 'dropped')
const addStep = (g: Item, title: string) =>
  addItem({ title, horizon: 'month', period: january.value, parentId: g.id, area: g.area })
</script>

<template>
  <section>
    <TextBox v-model="intention" :label="`Your intention for ${next}`" hint="One sentence. It stays at the top of Today all year." />
  </section>
  <section>
    <h2>Goals for {{ next }}</h2>
    <p class="lead">{{ low }}A few goals you'll keep beat a long list.</p>
    <ItemList horizon="year" :period="next" />
  </section>
  <section v-if="goals.length">
    <h2>First steps in January</h2>
    <p class="lead">What would move each goal this month? Steps appear in your January plan.</p>
    <div v-for="g in goals" :key="g.id" class="first">
      <h3>{{ g.title }}</h3>
      <ul class="plain"><li v-for="s in steps(g)" :key="s.id"><EditEntry :item="s" /></li></ul>
      <AddItem :label="`First step for ${g.title}`" @add="t => addStep(g, t)" />
    </div>
  </section>
</template>
