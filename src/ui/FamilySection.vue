<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import { invite, people, removePerson } from '../lib/account'
import { t } from '../lib/i18n'
import Sheet from './Sheet.vue'
import { showToast } from './state'

const text = computed(() => t.value.account)
const link = shallowRef<{ url: string; name: string }>(), leaving = shallowRef<{ id: string; name: string }>()
const busy = ref(false), error = shallowRef<Error>()
const canShare = computed(() => !!link.value && !!navigator.share)

async function attempt(f: () => Promise<unknown>) {
  busy.value = true
  error.value = undefined
  try { await f() } catch (e) { if ((e as Error).name !== 'AbortError') error.value = e as Error }
  busy.value = false
}
/** After #, so that the code is never sent to a server as part of an address. */
const make = (person?: { id: string; name: string }) => attempt(async () => {
  link.value = { url: `${location.origin}${location.pathname}#/join/${await invite(person?.id)}`, name: person?.name ?? '' }
})
const copy = () => attempt(async () => { await navigator.clipboard.writeText(link.value!.url); showToast(text.value.copied) })
const share = () => attempt(() => navigator.share({ title: 'Secretary', url: link.value!.url }))
const remove = () => attempt(async () => { const { id } = leaving.value!; leaving.value = undefined; await removePerson(id); showToast(t.value.removed) })
</script>

<template>
  <section>
    <h2>{{ text.family }}</h2>
    <p class="lead">{{ text.familyLead }}</p>
    <p v-if="error" class="error" role="alert">{{ error.message }}</p>
    <p v-if="!people.length">{{ text.nobody }}</p>
    <ul class="plain people">
      <li v-for="p in people" :key="p.id" :aria-label="p.name">
        <span class="avatar" aria-hidden="true">{{ [...p.name][0]!.toUpperCase() }}</span><b>{{ p.name }}</b>
        <span class="actions">
          <button class="quiet" :disabled="busy" :aria-label="text.resetLinkFor(p.name)" @click="make(p)">{{ text.resetLink }}</button>
          <button class="quiet" :disabled="busy" :aria-label="t.removeItem(p.name)" @click="leaving = p">{{ t.remove }}</button>
        </span>
      </li>
    </ul>
    <button class="invite" :disabled="busy" @click="make()">{{ text.invite }}</button>

    <Sheet v-if="link" :title="link.name ? text.resetTitle(link.name) : text.inviteTitle" @close="link = undefined">
      <p>{{ link.name ? text.resetLead(link.name) : text.inviteLead }}</p>
      <input class="link" readonly :aria-label="text.link" :value="link.url" @focus="($event.target as HTMLInputElement).select()">
      <div class="submit">
        <button :class="{ quiet: canShare }" @click="copy">{{ text.copy }}</button>
        <button v-if="canShare" @click="share">{{ text.share }}</button>
      </div>
    </Sheet>
    <Sheet v-if="leaving" :title="text.removeTitle(leaving.name)" :close-label="t.cancel" @close="leaving = undefined">
      <p>{{ text.removeText }}</p>
      <div class="submit"><button class="danger" @click="remove">{{ t.remove }}</button></div>
    </Sheet>
  </section>
</template>
