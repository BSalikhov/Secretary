<script setup lang="ts">
import { computed } from 'vue'
import { keyOf } from '../lib/dates'
import { t } from '../lib/i18n'
import { addItem, carry, setState, type Area, type Item } from '../lib/items'
import { goalsOf } from '../lib/review'
import { put } from '../lib/store'
import AddItem from './AddItem.vue'
import EditEntry from './EditEntry.vue'
import { all, now, showToast, withUndo } from './state'

const { year } = defineProps<{ year: number }>()
const next = computed(() => year + 1)
const done = computed(() => goalsOf(all.value, year, 'done'))
const open = computed(() => goalsOf(all.value, year, 'open'))
const settled = computed(() => goalsOf(all.value, year, 'carried', 'dropped'))

const add = (state: 'done' | 'open', title: string, area?: Area) => addItem({
  title, area, state, horizon: 'year', period: String(year),
  doneOn: state === 'done' ? keyOf('day', now.value) : undefined,
})
const act = (i: Item, text: string, f: () => void) => withUndo(i.id, text, f)
</script>

<template>
  <section>
    <h2>{{ t.whatYouDid(year) }}</h2>
    <p class="lead">{{ t.whatYouDidLead }}</p>
    <ul class="plain">
      <li v-for="i in done" :key="i.id">
        <EditEntry :item="i" />
        <button class="quiet" :aria-label="t.removeItem(i.title)" @click="act(i, t.removed, () => put({ id: i.id, deleted: true }))">{{ t.remove }}</button>
      </li>
    </ul>
    <AddItem :label="t.somethingDone" with-area @add="(title, a) => add('done', title, a)" />
  </section>
  <section>
    <h2>{{ t.unfinished }}</h2>
    <p class="lead">{{ t.unfinishedLead(next) }}</p>
    <ul class="plain">
      <li v-for="i in open" :key="i.id">
        <EditEntry :item="i" />
        <span class="actions">
          <button :aria-label="t.carryItem(i.title, String(next))" @click="showToast(t.carriedForward, carry(i, String(next)))">{{ t.carryTo(String(next)) }}</button>
          <button class="quiet" :aria-label="t.letItemGo(i.title)" @click="act(i, t.letGo, () => setState(i, 'dropped'))">{{ t.letItGo }}</button>
          <button class="quiet" :aria-label="t.itemIsDone(i.title)" @click="act(i, t.markedDone, () => setState(i, 'done', now))">{{ t.iDidIt }}</button>
        </span>
      </li>
      <li v-for="i in settled" :key="i.id" class="settled">
        <span>{{ i.title }}<small>{{ i.state === 'carried' ? t.carriedTo(String(next)) : t.letGo }}</small></span>
      </li>
    </ul>
    <AddItem :label="t.somethingUnfinished" with-area @add="(title, a) => add('open', title, a)" />
  </section>
</template>
