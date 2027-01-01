<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { t } from '../lib/i18n'
import { PRAYERS, prayerSettings, type Prayer } from '../lib/prayer'
import { checkReminders, reminderOptions as options, reminderState as state, saveReminderOptions, sendTest, turnOff, turnOn } from '../lib/reminders'
import BackLink from './BackLink.vue'
import { now, showToast } from './state'

const text = computed(() => t.value.prayer.remind)
const busy = ref(false), failed = ref(false)
onMounted(() => void checkReminders())

/** Starts at once, without waiting for anything: iPhones show their question only straight from a tap. */
async function attempt(f: () => Promise<unknown>) {
  const work = f()
  busy.value = true
  failed.value = false
  try { await work } catch { failed.value = true }
  busy.value = false
}
function togglePrayer(p: Prayer) {
  const on = new Set(options.value.prayers)
  if (!on.delete(p)) on.add(p)
  saveReminderOptions({ prayers: PRAYERS.filter(x => on.has(x)) })
}
</script>

<template>
  <main class="page">
    <header class="period">
      <BackLink />
      <h1>{{ text.title }}</h1>
    </header>
    <p class="lead">{{ text.lead }}</p>
    <p v-if="failed" class="error" role="alert">{{ text.failed }}</p>

    <p v-if="state === 'needsServer'" class="need">{{ text.needsServer }}</p>
    <template v-else-if="state === 'install'">
      <p class="need">{{ text.install }}</p>
      <ol class="how"><li v-for="s in text.installSteps" :key="s">{{ s }}</li></ol>
    </template>
    <p v-else-if="state === 'unsupported'" class="need">{{ text.unsupported }}</p>
    <template v-else-if="state === 'needsSync'">
      <p class="need">{{ text.needsSync }}</p>
      <a class="button" href="#/account">{{ t.account.signIn }}</a>
    </template>
    <p v-else-if="state === 'denied'" class="need">{{ text.denied }}</p>
    <template v-else-if="!prayerSettings().place">
      <p class="need">{{ text.needsPlace }}</p>
      <a class="button" href="#/prayer/times">{{ text.choosePlace }}</a>
    </template>
    <button v-else-if="state === 'off'" class="wide-button" :disabled="busy" @click="attempt(() => turnOn(now))">{{ busy ? text.turningOn : text.turnOn }}</button>

    <template v-else>
      <p class="need">{{ text.on }}</p>
      <section class="choices">
        <label class="switch"><span>{{ text.atStart }}</span>
          <input type="checkbox" :checked="options.start" @change="saveReminderOptions({ start: !options.start })">
        </label>
        <label>{{ text.before }}
          <select :value="options.before" @change="saveReminderOptions({ before: Number(($event.target as HTMLSelectElement).value) })">
            <option :value="0">{{ text.never }}</option>
            <option v-for="n in [10, 15, 30, 45, 60]" :key="n" :value="n">{{ text.minutes(n) }}</option>
          </select>
        </label>
        <small>{{ text.ishaNote }}</small>
      </section>
      <section class="choices">
        <label>{{ text.suhoor }}
          <select :value="options.suhoor" @change="saveReminderOptions({ suhoor: Number(($event.target as HTMLSelectElement).value) })">
            <option :value="0">{{ text.never }}</option>
            <option v-for="n in [30, 45, 60, 90]" :key="n" :value="n">{{ text.minutes(n) }}</option>
          </select>
        </label>
        <label class="switch"><span>{{ text.sunset }}</span>
          <input type="checkbox" :checked="options.sunset" @change="saveReminderOptions({ sunset: !options.sunset })">
        </label>
        <small>{{ text.fastingNote }}</small>
      </section>
      <section>
        <h2>{{ text.which }}</h2>
        <label v-for="p in PRAYERS" :key="p" class="switch"><span>{{ t.prayer.names[p] }}</span>
          <input type="checkbox" :checked="options.prayers.includes(p)" @change="togglePrayer(p)">
        </label>
      </section>
      <section class="actions">
        <button :disabled="busy" @click="attempt(async () => { await sendTest(); showToast(text.testSent) })">{{ text.test }}</button>
        <button class="quiet" :disabled="busy" @click="attempt(() => turnOff(now))">{{ text.turnOff }}</button>
      </section>
    </template>
  </main>
</template>
