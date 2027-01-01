<script setup lang="ts">
import { computed, onBeforeUnmount } from 'vue'
import { t } from '../lib/i18n'
import { syncStatus } from '../lib/sync'
import BookDays from './BookDays.vue'
import BookEditSheet from './BookEditSheet.vue'
import BookList from './BookList.vue'
import BookPage from './BookPage.vue'
import BookReading from './BookReading.vue'
import BookReminder from './BookReminder.vue'
import Icon from './Icon.vue'
import { quickAddOpen, route } from './state'

const page = computed(() => ['all', 'book', 'days', 'reminder'].includes(route.value[1]!) ? route.value[1]! : '')
const current = (...p: string[]) => p.includes(page.value) ? 'page' : undefined
// It is shared with the planner, where it would open another sheet.
onBeforeUnmount(() => { quickAddOpen.value = false })
</script>

<template>
  <div class="frame">
    <nav class="main" :aria-label="t.books.title">
      <a href="#/" class="only-wide"><Icon name="home" />{{ t.home }}<span v-if="syncStatus.error" class="dot" role="img" :aria-label="t.syncProblem" /></a>
      <a href="#/books" :aria-current="current('')"><Icon name="book" />{{ t.books.reading }}</a>
      <a href="#/books/all" :aria-current="current('all', 'book')"><Icon name="shelf" />{{ t.books.mine }}</a>
      <a href="#/books/days" :aria-current="current('days')"><Icon name="plan" />{{ t.books.days }}</a>
      <!-- On phones, the bell at the top of Reading leads there. -->
      <a href="#/books/reminder" class="only-wide" :aria-current="current('reminder')"><Icon name="bell" />{{ t.books.remind.title }}</a>
      <button class="new" :aria-label="t.books.addBook" aria-keyshortcuts="n" @click="quickAddOpen = true"><Icon name="plus" /><span>{{ t.books.addBook }}</span></button>
    </nav>
    <div class="content">
      <BookList v-if="page === 'all'" />
      <BookPage v-else-if="page === 'book'" :id="route[2] ?? ''" />
      <BookDays v-else-if="page === 'days'" :month="route[2]" />
      <BookReminder v-else-if="page === 'reminder'" />
      <BookReading v-else />
    </div>
    <BookEditSheet v-if="quickAddOpen" @close="quickAddOpen = false" />
  </div>
</template>
