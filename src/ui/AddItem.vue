<script setup lang="ts">
import { ref } from 'vue'
import { t } from '../lib/i18n'
import type { Area } from '../lib/items'
import AreaSelect from './AreaSelect.vue'

defineProps<{ label: string; withArea?: boolean }>()
const emit = defineEmits<{ add: [title: string, area?: Area] }>()
const title = ref('')
const area = ref<Area>()

function submit() {
  if (!title.value.trim()) return
  emit('add', title.value.trim(), area.value)
  title.value = ''
  area.value = undefined
}
</script>

<template>
  <form class="add" @submit.prevent="submit">
    <input v-model="title" :aria-label="label" :placeholder="label" enterkeyhint="done">
    <AreaSelect v-if="withArea" v-model="area" :label="t.newGoalArea" />
    <button :disabled="!title.trim()">{{ t.add }}</button>
  </form>
</template>
