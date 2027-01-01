<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import { lastBackup, saveBackup } from '../lib/file'
import { choice, LANGUAGES, setLanguage, t, type Language } from '../lib/i18n'
import { reminderState, turnOff } from '../lib/reminders'
import { parseBackup, restore, type Rec } from '../lib/store'
import { connect, disconnect, getSnapshot, listSnapshots, syncNow, syncStatus as sync } from '../lib/sync'
import BackLink from './BackLink.vue'
import { showToast } from './state'
import Sheet from './Sheet.vue'

/** Set when building for a host that only serves files, such as GitHub Pages. */
const noServer = !!import.meta.env.VITE_NO_SERVER
const key = ref(''), error = shallowRef<Error>(), busy = ref(false), last = ref(lastBackup())
const snapshots = ref<{ day: string; count: number }[]>()
const pending = ref<{ recs: Rec[]; from: string }>()

const when = (ms: number) => t.value.stamp(new Date(ms))
const status = computed(() => sync.value.error?.message ?? (sync.value.busy ? t.value.syncing
  : sync.value.lastAt ? t.value.upToDate(when(sync.value.lastAt)) : t.value.waitingSync))
const size = computed(() => {
  const n = pending.value?.recs.filter(r => r.type === 'item' && !r.deleted).length ?? 0
  return t.value.size(n)
})

async function attempt(f: () => Promise<unknown>) {
  error.value = undefined
  busy.value = true
  try { await f() } catch (e) { if ((e as Error).name !== 'AbortError') error.value = e as Error }
  busy.value = false
}
function onFile(e: Event) {
  const input = e.target as HTMLInputElement, file = input.files?.[0]
  if (file) void attempt(async () => {
    const text = await file.text()
    input.value = ''
    pending.value = { recs: parseBackup(text), from: file.name }
  })
}
/** Reminders come through the server, so they end with the connection. */
async function leave() {
  if (reminderState.value === 'on') await turnOff()
  disconnect()
  snapshots.value = undefined
}
function replace() {
  const { recs } = pending.value!
  pending.value = undefined
  showToast(t.value.backupRestored, restore(recs))
}
</script>

<template>
  <main class="page">
    <header class="period">
      <BackLink />
      <h1>{{ t.settings }}</h1>
    </header>
    <p v-if="error" class="error" role="alert">{{ error.message }}</p>
    <section>
      <h2 id="language">{{ t.language }}</h2>
      <select class="language" aria-labelledby="language" :value="choice" @change="setLanguage(($event.target as HTMLSelectElement).value as Language | '')">
        <option value="">{{ t.sameAsDevice }}</option>
        <option v-for="(name, code) in LANGUAGES" :key="code" :value="code" :lang="code">{{ name }}</option>
      </select>
    </section>
    <section>
      <h2>{{ t.sync }}</h2>
      <p v-if="noServer" class="lead">{{ t.noServer }}</p>
      <template v-else-if="sync.on">
        <p class="lead">{{ status }}</p>
        <div class="actions">
          <button :disabled="sync.busy" @click="syncNow()">{{ t.syncNow }}</button>
          <button class="quiet" @click="leave">{{ t.disconnect }}</button>
        </div>
      </template>
      <template v-else>
        <p class="lead">{{ t.connectLead }}</p>
        <form class="connect" @submit.prevent="attempt(() => connect(key.trim()))">
          <input v-model="key" type="password" autocomplete="current-password" :aria-label="t.syncKey" :placeholder="t.syncKey">
          <button :disabled="!key.trim() || busy">{{ t.connect }}</button>
        </form>
      </template>
    </section>
    <section>
      <h2>{{ t.backupFile }}</h2>
      <p class="lead">{{ last ? t.lastSaved(when(last)) : t.neverSaved }} {{ t.keepCopy }}</p>
      <div class="actions">
        <button :disabled="busy" @click="attempt(async () => { await saveBackup(); last = lastBackup() })">{{ t.saveBackup }}</button>
        <label class="button quiet">{{ t.restoreFile }}<input type="file" accept=".json,application/json" @change="onFile"></label>
      </div>
    </section>
    <section v-if="sync.on">
      <h2>{{ t.serverBackups }}</h2>
      <p class="lead">{{ t.serverBackupsLead }}</p>
      <button v-if="!snapshots" class="quiet" :disabled="busy" @click="attempt(async () => { snapshots = await listSnapshots() })">{{ t.showServerBackups }}</button>
      <p v-else-if="!snapshots.length">{{ t.noServerBackups }}</p>
      <ul v-else class="plain">
        <li v-for="s in snapshots" :key="s.day">
          <span>{{ s.day }}<small>{{ t.records(s.count) }}</small></span>
          <button class="quiet" :disabled="busy" :aria-label="t.restoreFrom(s.day)"
            @click="attempt(async () => { pending = { recs: await getSnapshot(s.day), from: s.day } })">{{ t.restore }}</button>
        </li>
      </ul>
    </section>
    <Sheet v-if="pending" :title="t.replaceTitle" :close-label="t.cancel" @close="pending = undefined">
      <p>{{ t.replaceText(pending.from, size) }}</p>
      <div class="submit"><button class="danger" @click="replace">{{ t.replaceButton }}</button></div>
    </Sheet>
  </main>
</template>
