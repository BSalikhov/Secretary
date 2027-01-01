<script setup lang="ts">
import { computed, ref } from 'vue'
import { relative, shift, spanOf } from '../lib/dates'
import { t } from '../lib/i18n'
import { percentOf, progress, reschedule, setState, type Item } from '../lib/items'
import EditSheet from './EditSheet.vue'
import Icon from './Icon.vue'
import { all, now, withUndo } from './state'
import { useSwipe } from './useSwipe'

/** `period` is the one on screen; a leftover's own period is earlier. */
const { item, period } = defineProps<{
  item: Item
  period: string
  /** Its place and how many can be sorted. Without it there is no handle. */
  place?: [n: number, total: number]
}>()
const emit = defineEmits<{ grab: [e: PointerEvent]; nudge: [by: -1 | 1, e: KeyboardEvent] }>()
const open = ref(false)

const h = computed(() => item.horizon)
const live = computed(() => item.state === 'open' || item.state === 'done')
const parent = computed(() => all.value.find(p => p.id === item.parentId))
const percent = computed(() => percentOf(all.value, item))
const percentText = computed(() => item.state === 'open' && percent.value ? t.value.donePercent(percent.value) : '')
const meta = computed(() => {
  const steps = progress(all.value, item)
  return [
    percentText.value,
    item.period < period && t.value.from(spanOf(h.value, item.period, now.value)),
    item.state === 'dropped' && t.value.letGo,
    item.state === 'carried' && t.value.carriedForward,
    item.by && t.value.byYear(item.by),
    steps.total > 0 && t.value.stepsDone(steps.done, steps.total),
  ].filter(m => !!m) as string[]
})

const next = computed(() => shift(h.value, period, 1))
const canMove = computed(() => item.state === 'open' && h.value !== 'later' && h.value !== 'year')
const toggle = () => setState(item, item.state === 'done' ? 'open' : 'done', now.value)
const postpone = () => withUndo(item.id, t.value.moved(spanOf(h.value, next.value, now.value)), () => reschedule(item, h.value, next.value))
const { dx, handlers, click } = useSwipe({
  right: () => live.value && toggle,
  left: () => canMove.value && postpone,
})
const hint = computed(() => dx.value > 0 ? (item.state === 'done' ? t.value.notDone : t.value.done)
  : relative(h.value, next.value, now.value))
</script>

<template>
  <li class="item" :class="item.state">
    <span v-if="dx" class="swipe" :class="dx > 0 ? 'right' : 'left'" :style="{ width: `${Math.abs(dx)}px` }" aria-hidden="true">{{ hint }}</span>
    <div class="row" :class="{ dragging: dx }" :style="dx ? { transform: `translateX(${dx}px)` } : undefined" v-on="handlers" @click.capture="click">
      <span class="tick-area">
        <input type="checkbox" :aria-label="item.title" :checked="item.state === 'done'" :disabled="!live"
          :class="{ part: percentText }" :style="{ '--percent': `${percent}%` }" @change="toggle">
      </span>
      <button class="open" :aria-label="`${t.editItem(item.title)}${percentText && `, ${percentText}`}`" aria-haspopup="dialog" @click="open = true">
        <Icon name="edit" />
        <span class="title">{{ item.title }}</span>
        <span v-if="item.note?.trim()" class="note">{{ item.note }}</span>
        <span v-if="parent" class="for">{{ t.forGoal(parent.title) }}</span>
        <span v-if="meta.length || item.area" class="meta">
          <span v-if="item.area" class="area" :class="item.area">{{ t.areas[item.area] }}</span>
          <span v-for="m in meta" :key="m">{{ m }}</span>
        </span>
      </button>
      <!-- .stop: dragging it must not also swipe the row. -->
      <button v-if="place" class="grip" :aria-label="t.reorder(item.title, ...place)" aria-keyshortcuts="ArrowUp ArrowDown"
        @pointerdown.stop="emit('grab', $event)" @keydown.up.prevent="emit('nudge', -1, $event)" @keydown.down.prevent="emit('nudge', 1, $event)">
        <Icon name="grip" />
      </button>
    </div>
    <EditSheet v-if="open" :item="item" :period="period" @close="open = false" />
  </li>
</template>
