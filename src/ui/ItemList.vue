<script setup lang="ts">
import { computed } from 'vue'
import { inSentence, type Horizon } from '../lib/dates'
import { addItem, visible, type Area } from '../lib/items'
import AddItem from './AddItem.vue'
import { all, now } from './state'
import ItemRow from './ItemRow.vue'

const { horizon, period } = defineProps<{ horizon: Horizon; period: string }>()
// Open first, then done, then let go or carried.
const rank = { open: 0, done: 1, dropped: 2, carried: 2 }
const list = computed(() => visible(all.value, horizon, period, now.value).sort((a, b) => rank[a.state] - rank[b.state]))
const isGoal = computed(() => horizon !== 'day' && horizon !== 'week')
const label = computed(() => `Add a ${isGoal.value ? 'goal' : 'task'}`
  + (horizon === 'later' ? '' : ` for ${inSentence(horizon, period, now.value)}`))
const add = (title: string, area?: Area) => addItem({ title, area, horizon, period })
</script>

<template>
  <TransitionGroup tag="ul" name="list" class="items">
    <ItemRow v-for="i in list" :key="i.id" :item="i" :period="period" />
  </TransitionGroup>
  <AddItem :label="label" :with-area="isGoal" @add="add" />
</template>
