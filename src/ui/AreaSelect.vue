<script setup lang="ts">
import { AREAS, type Area } from '../lib/items'

defineProps<{ label?: string }>()
const area = defineModel<Area>()
const onChange = (e: Event) => { area.value = ((e.target as HTMLSelectElement).value || undefined) as Area | undefined }
</script>

<template>
  <select :value="area ?? ''" :aria-label="label" @change="onChange">
    <option value="">No area</option>
    <option v-for="(name, key) in AREAS" :key="key" :value="key">{{ name }}</option>
  </select>
</template>
