<script setup lang="ts">
import { computed, ref } from 'vue'
import { currentBook } from '../lib/books'
import BookStopSheet from './BookStopSheet.vue'
import { updateText } from './useBook'

const book = computed(currentBook)
const open = ref(false)
</script>

<template>
  <button v-if="book" class="stop" @click="open = true">{{ updateText(book) }}</button>
  <BookStopSheet v-if="open && book" :id="book.id" @close="open = false" />
</template>
