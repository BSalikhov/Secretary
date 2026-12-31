<script setup lang="ts">
import { computed } from 'vue'
import { keyOf } from '../lib/dates'
import { t } from '../lib/i18n'
import { METHODS, PRAYERS, prayerSettings, prayerTimes, saveSettings, timeText, type Method, type Prayer } from '../lib/prayer'
import BackLink from './BackLink.vue'
import Icon from './Icon.vue'
import PlaceField from './PlaceField.vue'
import { now } from './state'

const s = computed(() => prayerSettings())
const times = computed(() => prayerTimes(keyOf('day', now.value)))
const valueOf = (e: Event) => (e.target as HTMLSelectElement).value
const signed = (n: number) => n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0'
function nudge(p: Prayer, by: number) {
  const n = Math.max(-60, Math.min(60, (s.value.adjust[p] ?? 0) + by))
  saveSettings({ adjust: { ...s.value.adjust, [p]: n } })
}
</script>

<template>
  <main class="page">
    <header class="period">
      <BackLink />
      <h1>{{ t.prayer.times }}</h1>
    </header>
    <section>
      <h2>{{ t.prayer.whereTitle }}</h2>
      <PlaceField />
    </section>
    <template v-if="s.place">
      <section class="fields">
        <label class="half">{{ t.prayer.method }}
          <select :value="s.method" @change="saveSettings({ method: valueOf($event) as Method })">
            <option v-for="(_, m) in METHODS" :key="m" :value="m">{{ t.prayer.methods[m] }}</option>
          </select>
        </label>
        <label class="half">{{ t.prayer.asrSchool }}
          <select :value="s.hanafi ? 'hanafi' : 'standard'" @change="saveSettings({ hanafi: valueOf($event) === 'hanafi' })">
            <option value="hanafi">{{ t.prayer.asrHanafi }}</option>
            <option value="standard">{{ t.prayer.asrStandard }}</option>
          </select>
        </label>
      </section>
      <p v-if="!times" class="error" role="alert">{{ t.prayer.noTimes }}</p>
      <section v-else>
        <h2>{{ t.prayer.adjust }}</h2>
        <p class="lead">{{ t.prayer.adjustLead }}</p>
        <ul class="plain nudges">
          <li v-for="p in PRAYERS" :key="p" :aria-label="t.prayer.names[p]">
            <b>{{ t.prayer.names[p] }}</b><time>{{ timeText(times[p]) }}</time>
            <span class="nudge">
              <button class="quiet" :aria-label="t.prayer.earlier(t.prayer.names[p])" @click="nudge(p, -1)"><Icon name="minus" /></button>
              <output>{{ signed(s.adjust[p] ?? 0) }}</output>
              <button class="quiet" :aria-label="t.prayer.later(t.prayer.names[p])" @click="nudge(p, 1)"><Icon name="plus" /></button>
            </span>
          </li>
        </ul>
      </section>
    </template>
  </main>
</template>
