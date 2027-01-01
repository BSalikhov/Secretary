<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import { account, changePassword, loadAccount, signIn, signOut, unsaved } from '../lib/account'
import { AppError, t } from '../lib/i18n'
import { needsInstalling, readingState, reminderState, turnOff } from '../lib/reminders'
import { getState } from '../lib/store'
import { connect, syncStatus as sync } from '../lib/sync'
import AccountForm from './AccountForm.vue'
import BackLink from './BackLink.vue'
import FamilySection from './FamilySection.vue'
import Sheet from './Sheet.vue'
import { showToast } from './state'

const noServer = !!import.meta.env.VITE_NO_SERVER
const text = computed(() => t.value.account)
const key = ref(''), busy = ref(false), error = shallowRef<Error>()
const leaving = ref(false), blocked = ref(false), changing = ref(false)
/** Signed out from elsewhere: the data is still here, and waits for the same person. */
const ended = computed(() => sync.value.error instanceof AppError && sync.value.error.key === 'signedOut')
const hasData = computed(() => Object.values(getState().records).some(r => !r.deleted))
onMounted(() => { if (sync.value.on) loadAccount().catch(() => {}) })

async function attempt(f: () => Promise<unknown>) {
  busy.value = true
  error.value = undefined
  try { await f() } catch (e) { error.value = e as Error }
  busy.value = false
}
const withKey = () => attempt(async () => { await connect(key.value.trim()); key.value = ''; await loadAccount() })
async function choose(name: string, password: string) {
  await changePassword('', password, name)
}
async function change(_: string, password: string, current: string) {
  await changePassword(current, password)
  changing.value = false
  showToast(text.value.changed)
}
async function leave(anyway: boolean) {
  await attempt(async () => {
    // Reminders come through the server, so they end with the session.
    if ([reminderState.value, readingState.value].includes('on') && (anyway || navigator.onLine !== false)) await turnOff(new Date(), 'all').catch(() => {})
    if (await signOut(anyway)) leaving.value = blocked.value = false
    else blocked.value = true
  })
}
</script>

<template>
  <main class="page">
    <header class="period">
      <BackLink />
      <h1>{{ text.title }}</h1>
    </header>
    <p v-if="error" class="error" role="alert">{{ error.message }}</p>
    <p v-if="noServer" class="need">{{ t.noServer }}</p>

    <template v-else-if="!sync.on">
      <p class="lead">{{ text.lead }}</p>
      <AccountForm :button="text.signIn" :submit="signIn" />
      <p v-if="hasData" class="lead">{{ text.adds }}</p>
      <p class="lead">{{ text.noAccount }} {{ text.forgot }}</p>
      <section>
        <h2>{{ text.keyTitle }}</h2>
        <p class="lead">{{ text.keyLead }}</p>
        <form class="connect" @submit.prevent="withKey">
          <input v-model="key" type="password" autocomplete="off" :aria-label="t.syncKey" :placeholder="t.syncKey">
          <button :disabled="!key.trim() || busy">{{ t.connect }}</button>
        </form>
      </section>
    </template>

    <template v-else>
      <template v-if="ended">
        <p class="error" role="alert">{{ sync.error!.message }}</p>
        <AccountForm :fixed="account?.name" :button="text.signIn" :submit="signIn" />
      </template>
      <section v-else-if="account && !account.name">
        <h2>{{ text.chooseTitle }}</h2>
        <p class="lead">{{ text.chooseLead }}</p>
        <AccountForm fresh :label="text.newPassword" :button="text.save" :submit="choose" />
      </section>
      <p v-else-if="account" class="who"><span class="avatar" aria-hidden="true">{{ [...account.name][0]!.toUpperCase() }}</span><span>{{ text.signedInAs(account.name) }}</span></p>

      <section v-if="account?.name && needsInstalling()" class="tip">
        <h2>{{ text.installTitle }}</h2>
        <p>{{ text.install }}</p>
      </section>
      <FamilySection v-if="account?.role === 'owner' && !ended" />
      <section class="actions">
        <button v-if="account?.name && !ended" class="quiet" @click="changing = true">{{ text.changePassword }}</button>
        <button class="quiet" @click="leaving = true">{{ text.signOut }}</button>
      </section>
    </template>

    <Sheet v-if="changing" :title="text.changePassword" :close-label="t.cancel" @close="changing = false">
      <AccountForm :fixed="account!.name" fresh current :label="text.newPassword" :button="text.save" :submit="change" />
    </Sheet>
    <Sheet v-if="leaving" :title="text.signOutTitle" :close-label="t.cancel" @close="leaving = blocked = false">
      <p>{{ !blocked ? text.signOutText : unsaved() ? text.unsaved(unsaved()) : text.unreachable }}</p>
      <div class="submit">
        <button v-if="blocked" class="danger" :disabled="busy" @click="leave(true)">{{ unsaved() ? text.signOutAnyway : text.signOutOffline }}</button>
        <button v-else :disabled="busy" @click="leave(false)">{{ text.signOutNow }}</button>
      </div>
    </Sheet>
  </main>
</template>
