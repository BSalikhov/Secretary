<script setup lang="ts">
import { computed } from 'vue'
import { books, currentBook } from '../lib/books'
import { t } from '../lib/i18n'
import BookFan from './BookFan.vue'
import { placeText, todayText } from './useBook'

const book = computed(currentBook)
</script>

<template>
  <BookFan :book="book" />
  <div>
    <h2>{{ t.books.title }}</h2>
    <template v-if="book">
      <p class="name">{{ book.title }}</p>
      <p>{{ placeText(book) }}</p>
      <p class="next whole">{{ todayText(book) }}</p>
    </template>
    <p v-else>{{ books().length ? t.books.noneNow : t.books.empty }}</p>
  </div>
</template>
