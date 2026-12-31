<script setup lang="ts">
import { computed } from 'vue'
import { keyOf } from '../lib/dates'
import { addItem, AREAS, carry, setState, type Area, type Item } from '../lib/items'
import { goalsOf } from '../lib/review'
import { put, undoPoint } from '../lib/store'
import AddItem from './AddItem.vue'
import { all, now, showToast } from './state'

const { year } = defineProps<{ year: number }>()
const next = computed(() => year + 1)
const done = computed(() => goalsOf(all.value, year, 'done'))
const open = computed(() => goalsOf(all.value, year, 'open'))
const settled = computed(() => goalsOf(all.value, year, 'carried', 'dropped'))

const add = (state: 'done' | 'open', title: string, area?: Area) => addItem({
  title, area, state, horizon: 'year', period: String(year),
  doneOn: state === 'done' ? keyOf('day', now.value) : undefined,
})
function act(i: Item, text: string, f: () => void) {
  const undo = undoPoint([i.id])
  f()
  showToast(text, undo)
}
</script>

<template>
  <section>
    <h2>What you did in {{ year }}</h2>
    <p class="lead">Big or small. Your photos, calendar and bank history are good reminders.</p>
    <ul class="plain">
      <li v-for="i in done" :key="i.id">
        <span>{{ i.title }}<small v-if="i.area">{{ AREAS[i.area] }}</small></span>
        <button class="quiet" :aria-label="`Remove ${i.title}`" @click="act(i, 'Removed', () => put({ id: i.id, deleted: true }))">Remove</button>
      </li>
    </ul>
    <AddItem label="Something you did" with-area @add="(t, a) => add('done', t, a)" />
  </section>
  <section>
    <h2>What you meant to do, but didn't finish</h2>
    <p class="lead">Add each one, then decide: does it still matter in {{ next }}?</p>
    <ul class="plain">
      <li v-for="i in open" :key="i.id">
        <span>{{ i.title }}<small v-if="i.area">{{ AREAS[i.area] }}</small></span>
        <span class="actions">
          <button :aria-label="`Carry ${i.title} to ${next}`" @click="showToast('Carried forward', carry(i, String(next)))">Carry to {{ next }}</button>
          <button class="quiet" :aria-label="`Let ${i.title} go`" @click="act(i, 'Let go', () => setState(i, 'dropped'))">Let it go</button>
          <button class="quiet" :aria-label="`${i.title} is done`" @click="act(i, 'Marked done', () => setState(i, 'done', now))">I did it</button>
        </span>
      </li>
      <li v-for="i in settled" :key="i.id" class="settled">
        <span>{{ i.title }}<small>{{ i.state === 'carried' ? `Carried to ${next}` : 'Let go' }}</small></span>
      </li>
    </ul>
    <AddItem label="Something unfinished" with-area @add="(t, a) => add('open', t, a)" />
  </section>
</template>
