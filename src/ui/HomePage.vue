<script setup lang="ts">
import { computed, ref } from 'vue'
import { keyOf, label } from '../lib/dates'
import { t } from '../lib/i18n'
import { inMenuOrder, moveInMenu } from '../lib/menu'
import { account, syncStatus } from '../lib/sync'
import { phaseOf } from '../lib/scene'
import { apps } from './apps'
import Icon from './Icon.vue'
import { now } from './state'
import { useSort } from './useSort'

/** Tiles have handles, and don't open. */
const editing = ref(false)
const noServer = !!import.meta.env.VITE_NO_SERVER
const signedIn = computed(() => syncStatus.value.on)
const greeting = computed(() => account.value?.name ? t.value.greetName(t.value.greet[phaseOf(now.value)], account.value.name) : t.value.greet[phaseOf(now.value)])
const ids = computed(() => inMenuOrder(apps.value.map(a => a.pages[0]!)))
const sorted = computed(() => ids.value.map(id => apps.value.find(a => a.pages[0] === id)!))
const { held, grab, nudge, offset } = useSort(() => ids.value, (from, to) => moveInMenu(ids.value, from, to), true)
</script>

<template>
  <main class="home">
    <header>
      <div>
        <h1>{{ greeting }}</h1>
        <p>{{ label('day', keyOf('day', now)) }}</p>
      </div>
      <a v-if="!noServer" href="#/account" :class="account?.name ? 'avatar' : 'sign-in'" :aria-label="account?.name ? t.account.of(account.name) : undefined">
        {{ account?.name ? [...account.name][0]!.toUpperCase() : signedIn ? t.account.title : t.account.signIn }}
      </a>
      <a href="#/settings" class="round" :aria-label="t.settings">
        <Icon name="settings" /><span v-if="syncStatus.error" class="dot" :title="t.syncProblem" />
      </a>
    </header>
    <div class="menu-edit"><button @click="editing = !editing">{{ editing ? t.menuDone : t.menuEdit }}</button></div>
    <ul class="apps" :class="{ editing, sorting: held !== undefined }">
      <li v-for="(a, n) in sorted" :key="a.href" :class="{ held: held === n }" :style="offset(n)">
        <a :href="a.href" @click="editing && $event.preventDefault()"><component :is="a.tile" /></a>
        <component :is="a.action" v-if="a.action && !editing" />
        <button v-if="editing" class="grip" :aria-label="t.reorder(a.title(), n + 1, sorted.length)" aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight"
          @pointerdown="grab($event, n)" @keydown.up.prevent="nudge($event, n, n - 1)" @keydown.left.prevent="nudge($event, n, n - 1)"
          @keydown.down.prevent="nudge($event, n, n + 1)" @keydown.right.prevent="nudge($event, n, n + 1)">
          <Icon name="grip" />
        </button>
      </li>
    </ul>
  </main>
</template>
