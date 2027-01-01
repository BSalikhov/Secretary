<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import { account, join, readInvite } from '../lib/account'
import { t } from '../lib/i18n'
import AccountForm from './AccountForm.vue'
import BackLink from './BackLink.vue'

const { code = '' } = defineProps<{ code?: string }>()
const text = computed(() => t.value.account)
/** Empty for someone new, a name for a new password. */
const person = ref<string>(), error = shallowRef<Error>()
onMounted(async () => {
  if (account.value) return
  try { person.value = await readInvite(code) } catch (e) { error.value = e as Error }
})
async function submit(name: string, password: string) {
  await join(code, name, password)
  location.replace('#/account')
}
</script>

<template>
  <main class="page">
    <header class="period">
      <BackLink />
      <h1>{{ person ? text.resetTitle(person) : text.joinTitle }}</h1>
    </header>
    <template v-if="account">
      <p class="need">{{ text.signedInAs(account.name) }}</p>
      <a class="button" href="#/account">{{ text.title }}</a>
    </template>
    <p v-else-if="error" class="error" role="alert">{{ error.message }}</p>
    <template v-else-if="person !== undefined">
      <p v-if="!person" class="lead">{{ text.joinLead }}</p>
      <AccountForm :fixed="person" fresh :button="person ? text.setPassword : text.join" :submit="submit" />
    </template>
  </main>
</template>
