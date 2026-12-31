<script setup lang="ts">
import { computed } from 'vue'
import { t } from '../lib/i18n'
import { saveFailed } from '../lib/store'
import { apps } from './apps'
import HomePage from './HomePage.vue'
import SettingsPage from './SettingsPage.vue'
import { route, toast } from './state'

const page = computed(() => {
  const first = route.value[0] ?? ''
  return apps.find(a => a.pages.includes(first))?.app ?? (first === 'settings' ? SettingsPage : HomePage)
})
function undo() {
  toast.value?.undo?.()
  toast.value = undefined
}
</script>

<template>
  <div class="shell">
    <p v-if="saveFailed" class="error banner" role="alert">{{ t.storageFull }}</p>
    <component :is="page" />
    <div class="toast" role="status">
      <p v-if="toast"><span>{{ toast.text }}</span><button v-if="toast.undo" @click="undo">{{ t.undo }}</button></p>
    </div>
  </div>
</template>
