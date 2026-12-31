<script setup lang="ts">
import { computed, ref } from 'vue'
import { lastBackup, saveBackup } from '../lib/file'
import { parseBackup, restore, type Rec } from '../lib/store'
import { connect, disconnect, getSnapshot, listSnapshots, syncNow, syncStatus as sync } from '../lib/sync'
import { showToast } from './state'
import Sheet from './Sheet.vue'

/** Set when building for a host that only serves files, such as GitHub Pages. */
const noServer = !!import.meta.env.VITE_NO_SERVER
const key = ref(''), error = ref(''), busy = ref(false), last = ref(lastBackup())
const snapshots = ref<{ day: string; count: number }[]>()
const pending = ref<{ recs: Rec[]; from: string }>()

const when = (t: number) => new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
const status = computed(() => sync.value.error ?? (sync.value.busy ? 'Syncing…'
  : sync.value.lastAt ? `Up to date. Last synced ${when(sync.value.lastAt)}.` : 'Waiting for the first sync.'))
const size = computed(() => {
  const n = pending.value?.recs.filter(r => r.type === 'item' && !r.deleted).length ?? 0
  return `${n} ${n === 1 ? 'plan or goal' : 'plans and goals'}`
})

async function attempt(f: () => Promise<unknown>) {
  error.value = ''
  busy.value = true
  try { await f() } catch (e) { if ((e as Error).name !== 'AbortError') error.value = (e as Error).message }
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
function replace() {
  const { recs } = pending.value!
  pending.value = undefined
  showToast('Backup restored', restore(recs))
}
</script>

<template>
  <main class="page">
    <header class="period">
      <h1>Settings</h1>
      <div class="pager"><a href="#/">Home</a></div>
    </header>
    <p v-if="error" class="error" role="alert">{{ error }}</p>
    <section>
      <h2>Sync</h2>
      <p v-if="noServer" class="lead">This copy of the app has no server, so your plans stay on this device. Save a backup to move them to another one.</p>
      <template v-else-if="sync.on">
        <p class="lead">{{ status }}</p>
        <div class="actions">
          <button :disabled="sync.busy" @click="syncNow()">Sync now</button>
          <button class="quiet" @click="disconnect(); snapshots = undefined">Disconnect this device</button>
        </div>
      </template>
      <template v-else>
        <p class="lead">Your plans are only on this device. Enter the sync key you set on your server to share them between devices.</p>
        <form class="connect" @submit.prevent="attempt(() => connect(key.trim()))">
          <input v-model="key" type="password" autocomplete="current-password" aria-label="Sync key" placeholder="Sync key">
          <button :disabled="!key.trim() || busy">Connect</button>
        </form>
      </template>
    </section>
    <section>
      <h2>Backup file</h2>
      <p class="lead">{{ last ? `Last saved ${when(last)}.` : 'You have not saved a backup on this device yet.' }} Keep a copy somewhere other than this device.</p>
      <div class="actions">
        <button :disabled="busy" @click="attempt(async () => { await saveBackup(); last = lastBackup() })">Save a backup</button>
        <label class="button quiet">Restore from a file<input type="file" accept=".json,application/json" @change="onFile"></label>
      </div>
    </section>
    <section v-if="sync.on">
      <h2>Server backups</h2>
      <p class="lead">The server keeps a copy from the start of each day you use the app, for the last 30 of those days.</p>
      <button v-if="!snapshots" class="quiet" :disabled="busy" @click="attempt(async () => { snapshots = await listSnapshots() })">Show server backups</button>
      <p v-else-if="!snapshots.length">None yet. The first one is made on your next sync.</p>
      <ul v-else class="plain">
        <li v-for="s in snapshots" :key="s.day">
          <span>{{ s.day }}<small>{{ s.count }} records</small></span>
          <button class="quiet" :disabled="busy" :aria-label="`Restore ${s.day}`"
            @click="attempt(async () => { pending = { recs: await getSnapshot(s.day), from: s.day } })">Restore</button>
        </li>
      </ul>
    </section>
    <Sheet v-if="pending" title="Replace everything here?" close-label="Cancel" @close="pending = undefined">
      <p>The backup from {{ pending.from }} replaces what is in the app now. It has {{ size }}. You can undo this right after.</p>
      <div class="submit"><button class="danger" @click="replace">Replace everything</button></div>
    </Sheet>
  </main>
</template>
