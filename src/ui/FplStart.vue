<script setup lang="ts">
import { ref } from 'vue'
import { hadTeam, myNumber, teamNumber } from '../lib/fpl'
import { t } from '../lib/i18n'
import { syncStatus } from '../lib/sync'
import BackLink from './BackLink.vue'
import { now } from './state'

const noServer = !!import.meta.env.VITE_NO_SERVER
const text = ref(''), busy = ref(false), problem = ref<Error>()
async function show() {
  busy.value = true
  problem.value = undefined
  try { await teamNumber(text.value, now.value.getTime()); location.hash = '#/fantasy' } catch (e) { problem.value = e as Error }
  busy.value = false
}
</script>

<template>
  <main class="page">
    <div class="title"><BackLink /><h1>{{ t.fantasy.title }}</h1></div>
    <p class="lead">{{ hadTeam && !myNumber ? t.fantasy.newSeason : t.fantasy.start }}</p>
    <p v-if="noServer" class="need">{{ t.fantasy.noServer }}</p>
    <template v-else-if="!syncStatus.on"><p class="need">{{ t.fantasy.signInFirst }}</p><a class="button" href="#/account">{{ t.account.signIn }}</a></template>
    <template v-else>
      <section>
        <h2>{{ t.fantasy.whichTeam }}</h2>
        <form class="account-form" @submit.prevent="show">
          <label>{{ t.fantasy.numberLabel }}<input v-model="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="fantasy.premierleague.com/entry/…"></label>
          <p v-if="problem" class="error" role="alert">{{ problem.message }}</p>
          <button :disabled="busy || !text.trim()">{{ busy ? t.fantasy.looking : t.fantasy.show }}</button>
        </form>
      </section>
      <section>
        <h2>{{ t.fantasy.whereNumber }}</h2>
        <ol class="how"><li v-for="s in t.fantasy.steps" :key="s">{{ s }}</li></ol>
        <p class="lead">{{ t.fantasy.noPassword }}</p>
        <a class="button quiet" href="https://fantasy.premierleague.com" target="_blank" rel="noopener">{{ t.fantasy.openFpl }}</a>
      </section>
    </template>
  </main>
</template>
