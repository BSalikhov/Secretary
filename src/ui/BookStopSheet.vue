<script setup lang="ts">
// Saves where the person stopped. Made for one hand in bed: big keys, and likely pages that save in one tap.
import { computed, ref } from 'vue'
import { bookOf, books, placeIn, readOn, savePlace } from '../lib/books'
import { clock, say } from '../lib/bookText'
import { t } from '../lib/i18n'
import Sheet from './Sheet.vue'
import { showToast } from './state'
import { amountText, todayKey } from './useBook'

const { id } = defineProps<{ id: string }>()
const emit = defineEmits<{ close: [] }>()
const chosen = ref(id)
const book = computed(() => bookOf(chosen.value))
/** The one it was opened for comes first, so that it is in view. */
const reading = computed(() => [...books().filter(b => b.id === id), ...books().filter(b => b.state === 'reading' && b.id !== id)])
/** Only digits: 435 is page 435, or 4:35. */
const typed = ref('')
const noting = ref(false), note = ref('')

const place = computed(() => book.value ? placeIn(book.value) : 0)
const shown = computed(() => book.value?.unit === 'minute' && typed.value ? `${typed.value.slice(0, -2) || '0'}:${typed.value.slice(-2).padStart(2, '0')}` : typed.value)
const value = computed(() => book.value?.unit === 'minute' ? Number(typed.value.slice(0, -2)) * 60 + Number(typed.value.slice(-2)) : Number(typed.value))
const last = computed(() => book.value?.unit === 'minute' ? clock(place.value) : String(place.value))
/** Where today began. */
const start = computed(() => place.value - (book.value && readOn(book.value, todayKey()) || 0))
const tooFar = computed(() => !!book.value?.total && value.value > book.value.total)
const ready = computed(() => !!typed.value && !tooFar.value)
const STEPS = { page: [10, 20, 30], percent: [1, 3, 5], minute: [15, 30, 45] }
const likely = computed(() => book.value ? [...new Set(STEPS[book.value.unit].map(n => Math.min(place.value + n, book.value!.total ?? Infinity)))].filter(n => n > place.value) : [])

function setDigits(s: string) { typed.value = s.replace(/\D/g, '').replace(/^0+/, '').slice(0, 5) }
function enter(e: Event) {
  const el = e.target as HTMLInputElement
  setDigits(el.value)
  el.value = shown.value
}
function choose(other: string) {
  chosen.value = other
  typed.value = ''
}
function save(to: number) {
  const b = book.value!, undo = savePlace(b, to, todayKey(), note.value.trim() || undefined)
  emit('close')
  showToast(say(t.value.books.saved, b.unit, to), undo)
}
</script>

<template>
  <Sheet :title="t.books.whereStop" @close="emit('close')">
    <form v-if="book" class="stop-sheet" @submit.prevent="ready && save(value)">
      <div v-if="reading.length > 1" class="pick" role="group" :aria-label="t.books.whichBook">
        <button v-for="b in reading" :key="b.id" type="button" :aria-pressed="b.id === chosen" @click="choose(b.id)">{{ b.title }}</button>
      </div>
      <p v-else class="one">{{ book.title }}</p>
      <p class="typed">
        <!-- No keyboard of the phone: the keys are below. A laptop's keyboard works. -->
        <input autofocus inputmode="none" autocomplete="off" :value="shown" :placeholder="last" :aria-label="t.books.place[book.unit]"
          :aria-invalid="tooFar" :style="{ width: `${Math.max(2, (shown || last).length) + 0.4}ch` }" @input="enter">
        <span>{{ book.total ? book.unit === 'percent' ? '%' : say(t.books.of, book.unit, book.total) : '' }}</span>
      </p>
      <p class="gain" role="status" :class="{ wrong: tooFar }">
        {{ tooFar ? say(t.books.tooFar, book.unit, book.total!) : !typed ? say(t.books.lastTime, book.unit, place)
          : value < start ? t.books.back : t.books.gain(amountText(book, value - start)) }}
      </p>
      <fieldset v-if="likely.length" class="likely">
        <legend>{{ t.books.oneTap }}</legend>
        <button v-for="n in likely" :key="n" type="button" @click="save(n)">{{ say(t.books.at, book.unit, n) }}</button>
      </fieldset>
      <div class="keys">
        <button v-for="n in 9" :key="n" type="button" @click="setDigits(typed + n)">{{ n }}</button>
        <button type="button" class="soft" @click="typed = ''">{{ t.books.clear }}</button>
        <button type="button" @click="setDigits(typed + '0')">0</button>
        <button type="button" :aria-label="t.books.deleteDigit" @click="typed = typed.slice(0, -1)">⌫</button>
      </div>
      <input v-if="noting" v-model="note" class="place-note" maxlength="300" :aria-label="t.books.placeNote" :placeholder="t.books.placeNote" @vue:mounted="({ el }: any) => el.focus()">
      <div class="finish">
        <button :disabled="!ready">{{ ready ? say(t.books.saveAt, book.unit, value) : t.books.save }}</button>
        <button v-if="!noting" type="button" class="quiet" @click="noting = true">{{ t.books.addPlaceNote }}</button>
      </div>
    </form>
  </Sheet>
</template>
