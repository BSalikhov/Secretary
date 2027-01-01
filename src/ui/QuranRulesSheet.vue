<script setup lang="ts">
import { t } from '../lib/i18n'
import RulesKey from './RulesKey.vue'
import Sheet from './Sheet.vue'

const emit = defineEmits<{ close: [] }>()
</script>

<template>
  <Sheet :title="t.quran.colours.title" @close="emit('close')">
    <RulesKey />
    <p class="lead hint">{{ t.quran.colours.lead }}</p>
    <p class="credit"><a href="https://github.com/quran-ws/quran-tajweed" target="_blank" rel="noopener">Quranpedia, Quran.ws, CC BY 4.0</a></p>
  </Sheet>
</template>
