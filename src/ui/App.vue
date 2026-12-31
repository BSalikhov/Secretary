<script setup lang="ts">
import { computed } from 'vue'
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
    <p v-if="saveFailed" class="error banner" role="alert">This device is out of storage, so new changes are not saved. Save a backup in Settings, then free some space.</p>
    <component :is="page" />
    <div class="toast" role="status">
      <p v-if="toast"><span>{{ toast.text }}</span><button v-if="toast.undo" @click="undo">Undo</button></p>
    </div>
  </div>
</template>
