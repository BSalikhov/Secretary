<script setup lang="ts">
// A transfer made in FPL that was not our idea.
import { computed, ref } from 'vue'
import { addMove, fpl, squad } from '../lib/fpl'
import { t } from '../lib/i18n'
import FplPerson from './FplPerson.vue'
import Sheet from './Sheet.vue'
import { showToast } from './state'
import { clubCode, player } from './useFpl'

const emit = defineEmits<{ close: [] }>()
const into = ref<number>(), out = ref<number>(), text = ref('')
const plain = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const found = computed(() => {
  const q = plain(text.value.trim())
  return q.length < 2 ? [] : Object.values(fpl.value.league!.players).filter(p => p.status !== 'u' && plain(p.name).includes(q) && !squad.value!.order.includes(p.id)).sort((a, b) => b.owned - a.owned).slice(0, 6)
})
/** Only someone in the same position can have made room. */
const room = computed(() => into.value ? squad.value!.order.filter(id => player(id)?.pos === player(into.value!)!.pos) : [])
const note = (id: number) => { const p = player(id)!; return `${clubCode(p.club)}, ${t.value.fantasy.positionNames[p.pos - 1]}, ${t.value.fantasy.price(p.price)}` }
function add() { const undo = addMove(out.value!, into.value!); emit('close'); showToast(t.value.fantasy.moveAdded, undo) }
</script>

<template>
  <Sheet :title="t.fantasy.addMove" @close="emit('close')">
    <label class="book-name">{{ t.fantasy.whoBought }}<input v-model="text" type="search" autocomplete="off" autofocus @input="into = out = undefined"></label>
    <template v-if="!into">
      <FplPerson v-for="p in found" :id="p.id" :key="p.id" :note="note(p.id)" @click="into = p.id" />
      <p v-if="text.trim().length > 1 && !found.length" class="hint">{{ t.fantasy.nobody }}</p>
    </template>
    <template v-else>
      <FplPerson :id="into" :note="note(into)" :aria-pressed="true" @click="into = out = undefined" />
      <h3 class="ask">{{ t.fantasy.whoSold }}</h3>
      <FplPerson v-for="id in room" :id="id" :key="id" :note="note(id)" :number="out === id ? '✓' : ''" :aria-pressed="out === id" @click="out = id" />
    </template>
    <div class="finish"><button :disabled="!into || !out" @click="add">{{ t.fantasy.addThis }}</button></div>
  </Sheet>
</template>
