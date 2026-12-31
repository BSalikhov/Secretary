<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { t } from '../lib/i18n'
import { percentOf, progress, setProgress, type Item } from '../lib/items'
import { all, now } from './state'

const { item } = defineProps<{ item: Item }>()
const saved = computed(() => percentOf(all.value, item))
const steps = computed(() => progress(all.value, item))
/** Follows the thumb while it is dragged. Saved on release, so passing 100% doesn't tick the task. */
const shown = ref(saved.value)
watch(saved, (v) => { shown.value = v })
</script>

<template>
  <div class="progress">
    <span>{{ t.howMuchDone }}</span>
    <output>{{ shown }}%</output>
    <template v-if="steps.total">
      <div class="bar" :style="{ '--percent': `${shown}%` }" />
      <small>{{ t.countedFromSteps(steps.done, steps.total) }}</small>
    </template>
    <input v-else type="range" min="0" max="100" step="5" :aria-label="t.howMuchDone" :aria-valuetext="`${shown}%`"
      :value="shown" :style="{ '--part': shown / 100 }"
      @input="shown = Number(($event.target as HTMLInputElement).value)" @change="setProgress(item, shown, now)">
  </div>
</template>
