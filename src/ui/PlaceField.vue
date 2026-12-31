<script setup lang="ts">
import { computed, ref } from 'vue'
import { t } from '../lib/i18n'
import { CITIES, defaultsFor, placeFrom, prayerSettings, saveSettings } from '../lib/prayer'

const place = computed(() => prayerSettings().place)
const cities = computed(() => Object.keys(CITIES).map(id => ({ id, name: t.value.cities[id]! })))
const busy = ref(false), failed = ref(false)

function choose(e: Event) {
  const city = (e.target as HTMLSelectElement).value
  if (city in CITIES) saveSettings({ place: { city }, ...defaultsFor(CITIES[city]![3]) })
}
function locate() {
  busy.value = true
  failed.value = false
  const fail = () => { busy.value = false; failed.value = true }
  if (!navigator.geolocation) return fail()
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    busy.value = false
    saveSettings(placeFrom(coords.latitude, coords.longitude, Intl.DateTimeFormat().resolvedOptions().timeZone).settings)
  }, fail, { timeout: 15_000, maximumAge: 3_600_000 })
}
</script>

<template>
  <div class="place">
    <button :class="{ quiet: place }" :disabled="busy" @click="locate">{{ busy ? t.prayer.locating : t.prayer.useLocation }}</button>
    <select :aria-label="t.prayer.city" :value="place?.city ?? (place ? 'here' : '')" @change="choose">
      <option v-if="place && !place.city" value="here">{{ t.prayer.myLocation }}</option>
      <option v-if="!place" value="" disabled>{{ t.prayer.chooseCity }}</option>
      <option v-for="c in cities" :key="c.id" :value="c.id">{{ c.name }}</option>
    </select>
    <p v-if="failed" class="error" role="alert">{{ t.prayer.locationFailed }}</p>
  </div>
</template>
