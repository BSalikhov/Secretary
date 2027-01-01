<script setup lang="ts">
// A book in a list, with the one thing to do with it.
import { computed } from 'vue'
import { finishedOn, placeIn, readAgain, startBook, type Book } from '../lib/books'
import { t } from '../lib/i18n'
import BookFan from './BookFan.vue'
import { showToast } from './state'
import { amountText, dateText, lastReadText, placeText, todayKey } from './useBook'

const { book } = defineProps<{ book: Book }>()
const emit = defineEmits<{ update: [] }>()
const details = computed(() => {
  const by = book.author ? [book.author] : []
  if (book.state === 'next') return [...by, ...book.total && book.unit !== 'percent' ? [amountText(book, book.total)] : []]
  if (book.state === 'finished') return [...by, ...finishedOn(book) ? [dateText(finishedOn(book)!)] : []]
  return [placeText(book), lastReadText(book)].filter(Boolean)
})
const button = computed(() => {
  const text = t.value.books, b = book
  const start = () => showToast(text.startedToast, startBook(b, todayKey()))
  return {
    reading: { name: text.updateTime, label: text.updateOf(b.title), act: () => emit('update') },
    next: { name: text.start, label: text.startOf(b.title), act: start },
    aside: { name: text.goOn, label: text.goOnOf(b.title), act: start },
    finished: { name: text.again, label: text.againOf(b.title), act: () => showToast(text.startedToast, readAgain(b, todayKey())) },
  }[b.state]
})
</script>

<template>
  <li>
    <BookFan v-if="book.state === 'reading' || (book.state === 'aside' && placeIn(book))" :book="book" small />
    <a class="go" :href="`#/books/book/${book.id}`"><b>{{ book.title }}</b><small v-for="d in details" :key="d">{{ d }}</small></a>
    <button class="quiet" :aria-label="button.label" @click="button.act">{{ button.name }}</button>
    <slot />
  </li>
</template>
