<script setup lang="ts">
import { computed } from 'vue'
import { keyOf, label } from '../lib/dates'
import { t } from '../lib/i18n'
import { inMenuOrder, moveInMenu } from '../lib/menu'
import { syncStatus } from '../lib/sync'
import { apps } from './apps'
import Icon from './Icon.vue'
import { now } from './state'
import { useSort } from './useSort'

const ids = computed(() => inMenuOrder(apps.map(a => a.pages[0]!)))
const sorted = computed(() => ids.value.map(id => apps.find(a => a.pages[0] === id)!))
const { held, grab, nudge, offset } = useSort(() => ids.value, (from, to) => moveInMenu(ids.value, from, to), true)
</script>

<template>
  <main class="home">
    <header>
      <div>
        <h1>Secretary</h1>
        <p>{{ label('day', keyOf('day', now)) }}</p>
      </div>
      <a href="#/settings" class="round" :aria-label="t.settings">
        <Icon name="settings" /><span v-if="syncStatus.error" class="dot" :title="t.syncProblem" />
      </a>
    </header>
    <ul class="apps" :class="{ sorting: held !== undefined }">
      <li v-for="(a, n) in sorted" :key="a.href" :class="{ held: held === n }" :style="offset(n)">
        <a :href="a.href"><component :is="a.tile" /></a>
        <button class="grip" :aria-label="t.reorder(a.title(), n + 1, sorted.length)" aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight"
          @pointerdown="grab($event, n)" @keydown.up.prevent="nudge($event, n, n - 1)" @keydown.left.prevent="nudge($event, n, n - 1)"
          @keydown.down.prevent="nudge($event, n, n + 1)" @keydown.right.prevent="nudge($event, n, n + 1)">
          <Icon name="grip" />
        </button>
      </li>
    </ul>
  </main>
</template>
