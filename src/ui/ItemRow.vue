<script setup lang="ts">
import { computed, ref } from 'vue'
import { inSentence, keyOf, shift } from '../lib/dates'
import { AREAS, carry, percentOf, possibleParents, progress, setState, type Item } from '../lib/items'
import { put, undoPoint } from '../lib/store'
import { all, now, showToast } from './state'
import AreaSelect from './AreaSelect.vue'
import ProgressField from './ProgressField.vue'
import Sheet from './Sheet.vue'
import { useSwipe } from './useSwipe'

/** `period` is the one on screen; a leftover's own period is earlier. */
const { item, period } = defineProps<{ item: Item; period: string }>()
const open = ref(false)

const h = computed(() => item.horizon)
const live = computed(() => item.state === 'open' || item.state === 'done')
const parent = computed(() => all.value.find(p => p.id === item.parentId))
const parents = computed(() => [...new Set([...(parent.value ? [parent.value] : []), ...possibleParents(all.value, h.value)])])
const next = computed(() => shift(h.value, period, 1))
const today = computed(() => keyOf('day', now.value))
const percent = computed(() => percentOf(all.value, item))
const percentText = computed(() => item.state === 'open' && percent.value ? `${percent.value}% done` : '')
const meta = computed(() => {
  const steps = progress(all.value, item)
  return [
    percentText.value,
    item.period < period && `From ${inSentence(h.value, item.period, now.value)}`,
    item.state === 'dropped' && 'Let go',
    item.state === 'carried' && 'Carried forward',
    item.by && `By ${item.by}`,
    steps.total > 0 && `${steps.done} of ${steps.total} steps`,
  ].filter(m => !!m) as string[]
})

const valueOf = (e: Event) => (e.target as HTMLInputElement).value
const edit = (patch: Partial<Item>) => put({ id: item.id, ...patch })
function setBy(e: Event) {
  const digits = valueOf(e).replace(/\D/g, '')
  ;(e.target as HTMLInputElement).value = digits
  edit({ by: digits || undefined })
}
function act(text: string, f: () => void) {
  const undo = undoPoint([item.id])
  open.value = false
  f()
  showToast(text, undo)
}
function carryOn() {
  open.value = false
  showToast(`Carried to ${next.value}`, carry(item, next.value))
}
const toggle = () => setState(item, item.state === 'done' ? 'open' : 'done', now.value)
const move = (to: string) => act(`Moved to ${inSentence(h.value, to, now.value)}`, () => edit({ period: to }))
const canMove = computed(() => item.state === 'open' && h.value !== 'later' && h.value !== 'year')
const { dx, handlers, click } = useSwipe({
  right: () => live.value && toggle,
  left: () => canMove.value && (() => move(next.value)),
})
const hint = computed(() => dx.value > 0 ? (item.state === 'done' ? 'Not done' : 'Done')
  : inSentence(h.value, next.value, now.value).replace(/^./, c => c.toUpperCase()))
</script>

<template>
  <li class="item" :class="item.state">
    <span v-if="dx" class="swipe" :class="dx > 0 ? 'right' : 'left'" aria-hidden="true">{{ hint }}</span>
    <div class="row" :class="{ dragging: dx }" :style="dx ? { transform: `translateX(${dx}px)` } : undefined" v-on="handlers" @click.capture="click">
      <span class="tick-area">
        <input type="checkbox" :aria-label="item.title" :checked="item.state === 'done'" :disabled="!live"
          :class="{ part: percentText }" :style="{ '--percent': `${percent}%` }" @change="toggle">
      </span>
      <button class="open" :aria-label="`Edit ${item.title}${percentText && `, ${percentText}`}`" aria-haspopup="dialog" @click="open = true">
        <span class="title">{{ item.title }}</span>
        <span v-if="item.note?.trim()" class="note">{{ item.note }}</span>
        <span v-if="parent" class="for">For {{ parent.title }}</span>
        <span v-if="meta.length || item.area" class="meta">
          <span v-if="item.area" class="area" :class="item.area">{{ AREAS[item.area] }}</span>
          <span v-for="m in meta" :key="m">{{ m }}</span>
        </span>
      </button>
    </div>
    <Sheet v-if="open" :title="h === 'day' || h === 'week' ? 'Edit task' : 'Edit goal'" @close="open = false">
      <div class="fields">
        <ProgressField v-if="live" class="wide" :item="item" />
        <label class="wide">Name<input :value="item.title" @input="edit({ title: valueOf($event) })"></label>
        <label class="wide">Description<textarea rows="2" :value="item.note" @input="edit({ note: valueOf($event) })" /></label>
        <label v-if="h !== 'later'">Serves the goal
          <select :value="item.parentId ?? ''" @change="edit({ parentId: valueOf($event) || undefined })">
            <option value="">None</option>
            <option v-for="p in parents" :key="p.id" :value="p.id">{{ p.title }} ({{ inSentence(p.horizon, p.period, now) }})</option>
          </select>
        </label>
        <label>Area of life<AreaSelect :model-value="item.area" @update:model-value="edit({ area: $event })" /></label>
        <label v-if="h === 'later'">Reach it by (year)
          <input inputmode="numeric" maxlength="5" :value="item.by" @input="setBy">
        </label>
        <div class="actions wide">
          <button v-if="item.state === 'open' && h === 'year'" @click="carryOn">Carry to {{ next }}</button>
          <button v-else-if="canMove" @click="move(next)">Move to {{ inSentence(h, next, now) }}</button>
          <button v-if="h === 'day' && item.period > today" @click="move(today)">Do it today</button>
          <button v-if="item.state === 'open'" @click="act('Let go', () => setState(item, 'dropped'))">Let it go</button>
          <button v-if="!live" @click="act('Active again', () => setState(item, 'open'))">Make it active again</button>
          <button class="danger" @click="act('Deleted', () => edit({ deleted: true }))">Delete</button>
        </div>
      </div>
    </Sheet>
  </li>
</template>
