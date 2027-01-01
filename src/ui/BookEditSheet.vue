<script setup lang="ts">
// Adds a book, or changes one. Changes are saved as they are typed, as in the planner.
import { computed, reactive, useId, watch } from 'vue'
import { addBook, editBook, hasReadings, removeBook, UNITS, type Book, type NewBook } from '../lib/books'
import { t } from '../lib/i18n'
import Sheet from './Sheet.vue'
import { route, showToast } from './state'
import { todayKey } from './useBook'

const { book } = defineProps<{ book?: Book }>()
const emit = defineEmits<{ close: [] }>()
const name = useId()
const text = (n?: number) => n ? String(n) : ''
const minutes = book?.unit === 'minute' ? book.total : undefined
const form = reactive({
  title: book?.title ?? '', author: book?.author ?? '', unit: book?.unit ?? 'page', pages: book?.unit === 'page' ? text(book.total) : '',
  hours: minutes ? String(Math.floor(minutes / 60)) : '', minutes: minutes ? String(minutes % 60) : '', from: text(book?.from), target: text(book?.target),
})
/** Once pages are saved, their number means nothing in another unit, and the first place is history. */
const fixed = computed(() => !!book && hasReadings(book))
const number = (s: string, max = 99_999) => Math.min(max, Number(s.replace(/\D/g, ''))) || undefined
const fields = computed<Omit<NewBook, 'state'>>(() => {
  const { unit } = form
  const total = unit === 'percent' ? 100 : unit === 'page' ? number(form.pages) : (number(form.hours, 999) ?? 0) * 60 + (number(form.minutes) ?? 0) || undefined
  return { title: form.title.trim(), author: form.author.trim() || undefined, unit, total, from: number(form.from, total), target: number(form.target, total) }
})
watch(fields, ({ title, ...rest }) => { if (book) editBook(book, { ...rest, title: title || book.title }) })

function add(state: 'reading' | 'next') {
  if (!fields.value.title) return
  addBook({ ...fields.value, state }, todayKey())
  emit('close')
  // A book being read is shown at once. One for later is in the list.
  location.hash = state === 'reading' ? '#/books' : '#/books/all'
  showToast(t.value.books.added(fields.value.title))
}
function remove() {
  emit('close')
  showToast(t.value.books.removed, removeBook(book!))
  if (route.value[1] === 'book') location.hash = '#/books/all'
}
</script>

<template>
  <Sheet :title="book ? t.books.edit : t.books.addBook" @close="emit('close')">
    <form @submit.prevent="book ? emit('close') : add('reading')">
      <label class="book-name">{{ t.books.name }}<input v-model="form.title" class="big" maxlength="300" :autofocus="!book" enterkeyhint="done"></label>
      <p v-if="!book" class="hint"><small>{{ t.books.titleEnough }}</small></p>
      <fieldset v-if="!fixed" class="chips">
        <legend>{{ t.books.countIn }}</legend>
        <label v-for="u in UNITS" :key="u"><input v-model="form.unit" type="radio" :name="name" :value="u"><span>{{ t.books.units[u] }}</span></label>
      </fieldset>
      <div class="fields">
        <label v-if="form.unit === 'page'" class="wide">{{ t.books.total }}<input v-model="form.pages" inputmode="numeric" maxlength="5"></label>
        <template v-else-if="form.unit === 'minute'">
          <label>{{ t.books.hours }}<input v-model="form.hours" inputmode="numeric" maxlength="3"></label>
          <label>{{ t.books.minutes }}<input v-model="form.minutes" inputmode="numeric" maxlength="2"></label>
        </template>
        <label v-if="!fixed" class="wide">{{ t.books.already[form.unit] }}<input v-model="form.from" inputmode="numeric" maxlength="5"></label>
        <label v-if="book" class="wide">{{ t.books.targetIn[form.unit] }}<input v-model="form.target" inputmode="numeric" maxlength="4"></label>
        <label class="wide">{{ t.books.author }}<input v-model="form.author" maxlength="200" enterkeyhint="done"></label>
        <div v-if="book" class="actions wide"><button type="button" class="danger" @click="remove">{{ t.delete }}</button></div>
      </div>
      <div v-if="!book" class="finish">
        <button :disabled="!form.title.trim()">{{ t.books.startReading }}</button>
        <button type="button" class="quiet" :disabled="!form.title.trim()" @click="add('next')">{{ t.books.readLater }}</button>
      </div>
    </form>
  </Sheet>
</template>
