<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { t } from '../lib/i18n'
import { checkReminders, readingReminder, readingState as state, saveReadingReminder, sendTest, turnOff, turnOn } from '../lib/reminders'
import Icon from './Icon.vue'
import { now, showToast } from './state'

const text = computed(() => t.value.books.remind)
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
const setTime = (e: Event) => { const { value } = e.target as HTMLInputElement; if (value) saveReadingReminder(value) }
</script>

<template>
  <main class="page">
    <header class="period">
      <a href="#/books" class="back" :aria-label="t.books.title"><Icon name="back" /></a>
      <h1>{{ text.title }}</h1>
    </header>
    <p class="lead">{{ text.lead }}</p>
    <p v-if="failed" class="error" role="alert">{{ shared.failed }}</p>

    <p v-if="state === 'needsServer'" class="need">{{ shared.needsServer }}</p>
    <template v-else-if="state === 'install'">
      <p class="need">{{ shared.install }}</p>
      <ol class="how"><li v-for="s in shared.installSteps" :key="s">{{ s }}</li></ol>
    </template>
    <p v-else-if="state === 'unsupported'" class="need">{{ shared.unsupported }}</p>
    <template v-else-if="state === 'needsSync'">
      <p class="need">{{ shared.needsSync }}</p>
      <a class="button" href="#/account">{{ t.account.signIn }}</a>
    </template>
    <p v-else-if="state === 'denied'" class="need">{{ shared.denied }}</p>
    <template v-else>
      <p v-if="state === 'on'" class="need">{{ text.on }}</p>
      <label class="at-time"><span>{{ text.time }}</span><input type="time" :value="readingReminder.time" @change="setTime"></label>
      <button v-if="state === 'off'" class="wide-button" :disabled="busy" @click="attempt(() => turnOn(now, 'books'))">{{ busy ? shared.turningOn : text.turnOn }}</button>
      <section v-else class="actions">
        <button :disabled="busy" @click="attempt(async () => { await sendTest(text); showToast(shared.testSent) })">{{ shared.test }}</button>
        <button class="quiet" :disabled="busy" @click="attempt(() => turnOff(now, 'books'))">{{ text.turnOff }}</button>
      </section>
    </template>
  </main>
</template>
