<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import { MIN_PASSWORD } from '../lib/account'
import { t } from '../lib/i18n'
import { MAX_NAME } from '../lib/login'

/** A name and a password. `fixed` is a name that can't be changed; `fresh` asks for a new password, `current` for the old one too. */
const { fixed = '', fresh = false, current = false, label = '', submit } = defineProps<{
  fixed?: string; fresh?: boolean; current?: boolean; label?: string; button: string
  submit: (name: string, password: string, current: string) => Promise<unknown>
}>()
const name = ref(''), password = ref(''), old = ref(''), shown = ref(false), busy = ref(false), error = shallowRef<Error>(), short = ref(false)
const type = computed(() => shown.value ? 'text' : 'password')
const message = computed(() => short.value ? t.value.account.atLeast(MIN_PASSWORD) : error.value?.message)

async function send() {
  error.value = undefined
  short.value = fresh && password.value.length < MIN_PASSWORD
  if (short.value) return
  busy.value = true
  try { await submit(fixed || name.value, password.value, old.value) } catch (e) { error.value = e as Error }
  busy.value = false
}
</script>

<template>
  <form class="account-form" @submit.prevent="send">
    <p v-if="message" class="error" role="alert">{{ message }}</p>
    <input v-if="fixed" class="away" :value="fixed" autocomplete="username" readonly tabindex="-1" aria-hidden="true">
    <label v-else>{{ t.account.name }}<input v-model="name" autocomplete="username" autocapitalize="words" :maxlength="MAX_NAME" required></label>
    <label v-if="current">{{ t.account.current }}<input v-model="old" :type="type" autocomplete="current-password" required></label>
    <label>{{ label || t.account.password }}<input v-model="password" :type="type" :autocomplete="fresh ? 'new-password' : 'current-password'" required></label>
    <small v-if="fresh && !short">{{ t.account.atLeast(MIN_PASSWORD) }}</small>
    <label class="check"><input v-model="shown" type="checkbox">{{ t.account.show }}</label>
    <button :disabled="busy">{{ busy ? t.account.busy : button }}</button>
  </form>
</template>
