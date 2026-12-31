<script setup lang="ts">
import { computed, ref } from 'vue'
import { inSentence, keyOf, relative, shift, whenChoices, type Horizon } from '../lib/dates'
import { carry, possibleParents, reschedule, setState, type Item } from '../lib/items'
import { put } from '../lib/store'
import AreaSelect from './AreaSelect.vue'
import ProgressField from './ProgressField.vue'
import Sheet from './Sheet.vue'
import { all, now, showToast, withUndo } from './state'

/** `period` is the one on screen; a leftover's own period is earlier. */
const { item, period } = defineProps<{ item: Item; period?: string }>()
const emit = defineEmits<{ close: [] }>()

const h = computed(() => item.horizon)
const live = computed(() => item.state === 'open' || item.state === 'done')
const parents = computed(() => {
  const parent = all.value.find(p => p.id === item.parentId)
  return [...new Set([...(parent ? [parent] : []), ...possibleParents(all.value, h.value)])]
})
const next = computed(() => shift(h.value, period ?? item.period, 1))
const today = computed(() => keyOf('day', now.value))
const canMove = computed(() => item.state === 'open' && h.value !== 'later' && h.value !== 'year')

const choices = computed(() => {
  const usual = whenChoices(now.value), id = `${h.value}/${item.period}`
  return usual.some(c => c.id === id) ? usual
    : [{ h: h.value, period: item.period, id, name: relative(h.value, item.period, now.value) }, ...usual]
})
/** Moved only when confirmed: typing a date passes through other valid dates. */
const date = ref(item.period)
const dateReady = computed(() => /^2\d{3}-\d\d-\d\d$/.test(date.value) && date.value !== item.period)

const valueOf = (e: Event) => (e.target as HTMLInputElement).value
const edit = (patch: Partial<Item>) => put({ id: item.id, ...patch })
function setName(e: Event) {
  if (valueOf(e).trim()) edit({ title: valueOf(e) })
}
function setBy(e: Event) {
  const digits = valueOf(e).replace(/\D/g, '')
  ;(e.target as HTMLInputElement).value = digits
  edit({ by: digits || undefined })
}
function act(text: string, f: () => void) {
  emit('close')
  withUndo(item.id, text, f)
}
const moveTo = (to: Horizon, p: string) => act(`Moved to ${inSentence(to, p, now.value)}`, () => reschedule(item, to, p))
function setWhen(id: string) {
  const c = choices.value.find(x => x.id === id)
  if (c) moveTo(c.h, c.period)
}
function carryOn() {
  emit('close')
  showToast(`Carried to ${next.value}`, carry(item, next.value))
}
</script>

<template>
  <Sheet :title="h === 'day' || h === 'week' ? 'Edit task' : 'Edit goal'" @close="emit('close')">
    <div class="fields">
      <ProgressField v-if="live" class="wide" :item="item" />
      <label class="wide">Name<input :value="item.title" @input="setName" @blur="($event.target as HTMLInputElement).value = item.title"></label>
      <label class="wide">Description<textarea rows="2" :value="item.note" @input="edit({ note: valueOf($event) })" /></label>
      <label v-if="live" :class="{ wide: h !== 'day' }">When
        <select :value="`${h}/${item.period}`" @change="setWhen(valueOf($event))">
          <option v-for="c in choices" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
      </label>
      <div v-if="live && h === 'day'" class="date">
        <label>Date<input v-model="date" type="date"></label>
        <button v-if="dateReady" class="wide" @click="moveTo('day', date)">Move to {{ inSentence('day', date, now) }}</button>
      </div>
      <label v-if="h !== 'later'" class="half">Serves the goal
        <select :value="item.parentId ?? ''" @change="edit({ parentId: valueOf($event) || undefined })">
          <option value="">None</option>
          <option v-for="p in parents" :key="p.id" :value="p.id">{{ p.title }} ({{ inSentence(p.horizon, p.period, now) }})</option>
        </select>
      </label>
      <label class="half">Area of life<AreaSelect :model-value="item.area" @update:model-value="edit({ area: $event })" /></label>
      <label v-if="h === 'later'">Reach it by (year)
        <input inputmode="numeric" maxlength="5" :value="item.by" @input="setBy">
      </label>
      <div class="actions wide">
        <button v-if="item.state === 'open' && h === 'year'" @click="carryOn">Carry to {{ next }}</button>
        <button v-else-if="canMove" @click="moveTo(h, next)">Move to {{ inSentence(h, next, now) }}</button>
        <button v-if="h === 'day' && item.period > today" @click="moveTo('day', today)">Do it today</button>
        <button v-if="item.state === 'open'" @click="act('Let go', () => setState(item, 'dropped'))">Let it go</button>
        <button v-if="!live" @click="act('Active again', () => setState(item, 'open'))">Make it active again</button>
        <button class="danger" @click="act('Deleted', () => edit({ deleted: true }))">Delete</button>
      </div>
    </div>
  </Sheet>
</template>
