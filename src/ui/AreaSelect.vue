<script setup lang="ts">
import { t } from '../lib/i18n'
import { AREAS, type Area } from '../lib/items'

defineProps<{ label?: string }>()
const area = defineModel<Area>()
const onChange = (e: Event) => { area.value = ((e.target as HTMLSelectElement).value || undefined) as Area | undefined }
</script>

<template>
  <select :value="area ?? ''" :aria-label="label" @change="onChange">
    <option value="">{{ t.noArea }}</option>
    <option v-for="a in AREAS" :key="a" :value="a">{{ t.areas[a] }}</option>
  </select>
</template>
