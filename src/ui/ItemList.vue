<script setup lang="ts">
import { computed } from 'vue'
import { spanOf, type Horizon } from '../lib/dates'
import { t } from '../lib/i18n'
import { addItem, reorder, visible, type Area } from '../lib/items'
import AddItem from './AddItem.vue'
import { all, now } from './state'
import ItemRow from './ItemRow.vue'
import { useSort } from './useSort'

const { horizon, period } = defineProps<{ horizon: Horizon; period: string }>()
// Open first, then done, then let go or carried.
const rank = { open: 0, done: 1, dropped: 2, carried: 2 }
const list = computed(() => visible(all.value, horizon, period, now.value).sort((a, b) => rank[a.state] - rank[b.state]))
const open = computed(() => list.value.filter(i => i.state === 'open'))
const { held, grab, nudge, offset } = useSort(() => open.value.map(i => i.id), (from, to) => reorder(open.value, from, to))
const isGoal = computed(() => horizon !== 'day' && horizon !== 'week')
const label = computed(() => t.value.addFor(spanOf(horizon, period, now.value), isGoal.value))
const add = (title: string, area?: Area) => addItem({ title, area, horizon, period })
</script>

<template>
  <!-- During a drag the rows are placed by `offset`, so the list's own animation waits. -->
  <TransitionGroup tag="ul" name="list" :move-class="held === undefined ? 'list-move' : 'still'" class="items" :class="{ sorting: held !== undefined }">
    <ItemRow v-for="(i, n) in list" :key="i.id" :item="i" :period="period"
      :place="i.state === 'open' && open.length > 1 ? [n + 1, open.length] : undefined"
      :class="{ held: held === n }" :style="offset(n)" @grab="grab($event, n)" @nudge="(by, e) => nudge(e, n, n + by)" />
  </TransitionGroup>
  <AddItem :label="label" :with-area="isGoal" @add="add" />
</template>
