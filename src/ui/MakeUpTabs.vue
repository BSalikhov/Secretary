<script setup lang="ts">
// Prayers and fasts are made up in two apps. Each list leads to the other.
import { t } from '../lib/i18n'

defineProps<{ page: 'prayers' | 'fasts' }>()
</script>

<template>
  <nav class="tabs" :aria-label="t.prayer.makeUp">
    <a href="#/prayer/makeup" :aria-current="page === 'prayers' ? 'page' : undefined">{{ t.fasting.prayers }}</a>
    <a href="#/fasting/makeup" :aria-current="page === 'fasts' ? 'page' : undefined">{{ t.fasting.fasts }}</a>
  </nav>
</template>
