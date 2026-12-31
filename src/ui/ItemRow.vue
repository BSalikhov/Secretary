<script setup lang="ts">
import { computed, ref } from 'vue'
import { inSentence, shift } from '../lib/dates'
import { AREAS, percentOf, progress, reschedule, setState, type Item } from '../lib/items'
import EditSheet from './EditSheet.vue'
import Icon from './Icon.vue'
import { all, now, withUndo } from './state'
import { useSwipe } from './useSwipe'

/** `period` is the one on screen; a leftover's own period is earlier. */
const { item, period } = defineProps<{ item: Item; period: string }>()
const open = ref(false)

const h = computed(() => item.horizon)
const live = computed(() => item.state === 'open' || item.state === 'done')
const parent = computed(() => all.value.find(p => p.id === item.parentId))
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

const next = computed(() => shift(h.value, period, 1))
const nextName = computed(() => inSentence(h.value, next.value, now.value))
const canMove = computed(() => item.state === 'open' && h.value !== 'later' && h.value !== 'year')
const toggle = () => setState(item, item.state === 'done' ? 'open' : 'done', now.value)
const postpone = () => withUndo(item.id, `Moved to ${nextName.value}`, () => reschedule(item, h.value, next.value))
const { dx, handlers, click } = useSwipe({
  right: () => live.value && toggle,
  left: () => canMove.value && postpone,
})
const hint = computed(() => dx.value > 0 ? (item.state === 'done' ? 'Not done' : 'Done')
  : nextName.value.replace(/^./, c => c.toUpperCase()))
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
        <Icon name="edit" />
        <span class="title">{{ item.title }}</span>
        <span v-if="item.note?.trim()" class="note">{{ item.note }}</span>
        <span v-if="parent" class="for">For {{ parent.title }}</span>
        <span v-if="meta.length || item.area" class="meta">
          <span v-if="item.area" class="area" :class="item.area">{{ AREAS[item.area] }}</span>
          <span v-for="m in meta" :key="m">{{ m }}</span>
        </span>
      </button>
    </div>
    <EditSheet v-if="open" :item="item" :period="period" @close="open = false" />
  </li>
</template>
