<script setup lang="ts">
import { t } from '../lib/i18n'
import { syncStatus } from '../lib/sync'
import Icon from './Icon.vue'
</script>

<template>
  <a href="#/" class="back" :aria-label="t.backToMenu">
    <Icon name="back" /><span v-if="syncStatus.error" class="dot" :title="t.syncProblem" />
  </a>
</template>
