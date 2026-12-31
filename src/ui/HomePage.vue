<script setup lang="ts">
import { keyOf, label } from '../lib/dates'
import { t } from '../lib/i18n'
import { syncStatus } from '../lib/sync'
import { apps } from './apps'
import Icon from './Icon.vue'
import { now } from './state'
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
    <ul class="apps">
      <li v-for="a in apps" :key="a.href"><a :href="a.href"><component :is="a.tile" /></a></li>
    </ul>
  </main>
</template>
