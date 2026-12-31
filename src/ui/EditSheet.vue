<script setup lang="ts">
import { computed, ref } from 'vue'
import { keyOf, relative, shift, spanOf, whenChoices, type Horizon } from '../lib/dates'
import { t } from '../lib/i18n'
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
const moveTo = (to: Horizon, p: string) => act(t.value.moved(spanOf(to, p, now.value)), () => reschedule(item, to, p))
function setWhen(id: string) {
  const c = choices.value.find(x => x.id === id)
  if (c) moveTo(c.h, c.period)
}
function carryOn() {
  emit('close')
  showToast(t.value.carriedTo(next.value), carry(item, next.value))
}
</script>

<template>
  <Sheet :title="h === 'day' || h === 'week' ? t.editTask : t.editGoal" @close="emit('close')">
    <div class="fields">
      <ProgressField v-if="live" class="wide" :item="item" />
      <label class="wide">{{ t.name_ }}<input :value="item.title" @input="setName" @blur="($event.target as HTMLInputElement).value = item.title"></label>
      <label class="wide">{{ t.description }}<textarea rows="2" :value="item.note" @input="edit({ note: valueOf($event) })" /></label>
      <label v-if="live" :class="{ wide: h !== 'day' }">{{ t.when }}
        <select :value="`${h}/${item.period}`" @change="setWhen(valueOf($event))">
          <option v-for="c in choices" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
      </label>
      <div v-if="live && h === 'day'" class="date">
        <label>{{ t.date }}<input v-model="date" type="date"></label>
        <button v-if="dateReady" class="wide" @click="moveTo('day', date)">{{ t.move(spanOf('day', date, now)) }}</button>
      </div>
      <label v-if="h !== 'later'" class="half">{{ t.servesGoal }}
        <select :value="item.parentId ?? ''" @change="edit({ parentId: valueOf($event) || undefined })">
          <option value="">{{ t.none }}</option>
          <option v-for="p in parents" :key="p.id" :value="p.id">{{ p.title }} ({{ t.within(spanOf(p.horizon, p.period, now)) }})</option>
        </select>
      </label>
      <label class="half">{{ t.area }}<AreaSelect :model-value="item.area" @update:model-value="edit({ area: $event })" /></label>
      <label v-if="h === 'later'">{{ t.reachBy }}
        <input inputmode="numeric" maxlength="5" :value="item.by" @input="setBy">
      </label>
      <div class="actions wide">
        <button v-if="item.state === 'open' && h === 'year'" @click="carryOn">{{ t.carryTo(next) }}</button>
        <button v-else-if="canMove" @click="moveTo(h, next)">{{ t.move(spanOf(h, next, now)) }}</button>
        <button v-if="h === 'day' && item.period > today" @click="moveTo('day', today)">{{ t.doToday }}</button>
        <button v-if="item.state === 'open'" @click="act(t.letGo, () => setState(item, 'dropped'))">{{ t.letItGo }}</button>
        <button v-if="!live" @click="act(t.activeAgain, () => setState(item, 'open'))">{{ t.makeActive }}</button>
        <button class="danger" @click="act(t.deleted, () => edit({ deleted: true }))">{{ t.delete }}</button>
      </div>
    </div>
  </Sheet>
</template>
