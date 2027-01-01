<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { t } from '../lib/i18n'
import { checkReminders, deadlineReminder, footballState as state, saveDeadlineReminder, sendTest, turnOff, turnOn } from '../lib/reminders'
import Icon from './Icon.vue'
import { now, showToast } from './state'

const text = computed(() => t.value.fantasy.remind)
/** What a device needs is the same as for prayers. */
const shared = computed(() => t.value.prayer.remind)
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
const on = (e: Event) => (e.target as HTMLInputElement).checked
</script>

<template>
  <main class="page">
    <header class="period"><a href="#/fantasy" class="back" :aria-label="t.fantasy.week"><Icon name="back" /></a><h1>{{ text.title }}</h1></header>
    <p class="lead">{{ text.lead }}</p>
    <p v-if="failed" class="error" role="alert">{{ shared.failed }}</p>

    <p v-if="state === 'needsServer'" class="need">{{ shared.needsServer }}</p>
    <template v-else-if="state === 'install'">
      <p class="need">{{ shared.install }}</p>
      <ol class="how"><li v-for="s in shared.installSteps" :key="s">{{ s }}</li></ol>
    </template>
    <p v-else-if="state === 'unsupported'" class="need">{{ shared.unsupported }}</p>
    <template v-else-if="state === 'needsSync'"><p class="need">{{ shared.needsSync }}</p><a class="button" href="#/account">{{ t.account.signIn }}</a></template>
    <p v-else-if="state === 'denied'" class="need">{{ shared.denied }}</p>
    <template v-else>
      <p v-if="state === 'on'" class="need">{{ text.on }}</p>
      <label class="switch"><span>{{ text.evening }}</span><input type="checkbox" :checked="deadlineReminder.evening" @change="saveDeadlineReminder({ evening: on($event) })"></label>
      <label class="switch"><span>{{ text.hours }}</span><input type="checkbox" :checked="deadlineReminder.hours" @change="saveDeadlineReminder({ hours: on($event) })"></label>
      <button v-if="state === 'off'" class="wide-button another" :disabled="busy" @click="attempt(() => turnOn(now, 'football'))">{{ busy ? shared.turningOn : text.turnOn }}</button>
      <section v-else class="actions">
        <button :disabled="busy" @click="attempt(async () => { await sendTest(text); showToast(shared.testSent) })">{{ shared.test }}</button>
        <button class="quiet" :disabled="busy" @click="attempt(() => turnOff(now, 'football'))">{{ text.turnOff }}</button>
      </section>
    </template>
  </main>
</template>
