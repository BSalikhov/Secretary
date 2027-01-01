<script setup lang="ts">
import { computed, ref } from 'vue'
import { addNote, placeIn, type Book, type BookNote } from '../lib/books'
import { t } from '../lib/i18n'
import { put } from '../lib/store'
import Sheet from './Sheet.vue'
import { showToast, withUndo } from './state'

const { book, note } = defineProps<{ book: Book; note?: BookNote }>()
const emit = defineEmits<{ close: [] }>()
const text = ref(note?.text ?? ''), quote = ref(note?.quote ?? false)
const at = ref(String((note ? note.at : placeIn(book)) || ''))
const digits = computed(() => Number(at.value.replace(/\D/g, '')) || undefined)
function save() {
  if (!text.value.trim()) return
  const fields = { text: text.value.trim(), quote: quote.value, at: digits.value }
  emit('close')
  if (note) return withUndo(note.id, t.value.books.noteSaved, () => put({ id: note.id, ...fields }))
  const id = addNote(book.id, fields)
  showToast(t.value.books.noteSaved, () => put({ id, deleted: true }))
}
function remove() {
  emit('close')
  withUndo(note!.id, t.value.books.noteDeleted, () => put({ id: note!.id, deleted: true }))
}
</script>

<template>
  <Sheet :title="note ? t.books.editNote : t.books.addNote" :close-label="t.cancel" @close="emit('close')">
    <form @submit.prevent="save">
      <div class="fields">
        <label class="wide">{{ t.books.noteText }}<textarea v-model="text" rows="4" maxlength="5000" :autofocus="!note" /></label>
        <label v-if="book.unit !== 'minute'" class="wide">{{ t.books.place[book.unit] }}<input v-model="at" inputmode="numeric" maxlength="5"></label>
      </div>
      <label class="switch"><span>{{ t.books.isQuote }}</span><input v-model="quote" type="checkbox"></label>
      <div class="finish">
        <button :disabled="!text.trim()">{{ t.books.save }}</button>
        <button v-if="note" type="button" class="danger" @click="remove">{{ t.delete }}</button>
      </div>
    </form>
  </Sheet>
</template>
