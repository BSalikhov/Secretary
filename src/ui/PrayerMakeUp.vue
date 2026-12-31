<script setup lang="ts">
import { computed } from 'vue'
import { t } from '../lib/i18n'
import { earlier, makeUpOne, owed, PRAYERS, setEarlier, type Prayer } from '../lib/prayer'
import BackLink from './BackLink.vue'
import { showToast } from './state'

const counts = computed(() => owed())
const list = computed(() => PRAYERS.filter(p => counts.value[p]))
const made = (p: Prayer) => showToast(t.value.prayer.madeUp(t.value.prayer.names[p]), makeUpOne(p))
function enter(p: Prayer, e: Event) {
  const input = e.target as HTMLInputElement
  setEarlier(p, Number(input.value))
  input.value = String(earlier(p))
}
</script>

<template>
  <main class="page">
    <header class="period">
      <BackLink />
      <h1>{{ t.prayer.makeUp }}</h1>
    </header>
    <p v-if="!list.length" class="none">{{ t.prayer.nothingOwed }}</p>
    <p class="lead">{{ t.prayer.owedLead }}</p>
    <ul class="plain owed">
      <li v-for="p in list" :key="p">
        <span><b>{{ t.prayer.names[p] }}</b><small>{{ t.prayer.left(counts[p]) }}</small></span>
        <button :aria-label="t.prayer.madeOneOf(t.prayer.names[p])" @click="made(p)">{{ t.prayer.madeOne }}</button>
      </li>
    </ul>
    <section>
      <h2>{{ t.prayer.before }}</h2>
      <p class="lead">{{ t.prayer.beforeLead }}</p>
      <div class="before">
        <label v-for="p in PRAYERS" :key="p">{{ t.prayer.names[p] }}
          <input type="number" inputmode="numeric" min="0" :value="earlier(p)" @change="enter(p, $event)">
        </label>
      </div>
    </section>
  </main>
</template>
