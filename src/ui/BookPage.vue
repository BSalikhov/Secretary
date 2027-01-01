<script setup lang="ts">
import { computed, ref } from 'vue'
import { bookOf, finishBook, finishDay, finishedOn, notesOf, placeIn, putAside, readAgain, startBook, type BookNote } from '../lib/books'
import { say } from '../lib/bookText'
import { t } from '../lib/i18n'
import BookEditSheet from './BookEditSheet.vue'
import BookFan from './BookFan.vue'
import BookNoteSheet from './BookNoteSheet.vue'
import BookStopSheet from './BookStopSheet.vue'
import Icon from './Icon.vue'
import { showToast } from './state'
import { amountText, dateText, todayKey, todayText, updateText } from './useBook'

const { id } = defineProps<{ id: string }>()
const book = computed(() => bookOf(id))
const place = computed(() => book.value ? placeIn(book.value) : 0)
const ends = computed(() => book.value?.state === 'reading' ? finishDay(book.value, todayKey()) : undefined)
const notes = computed(() => notesOf(id))
const updating = ref(false), editing = ref(false)
const noting = ref<BookNote | true>()
const start = () => showToast(t.value.books.startedToast, startBook(book.value!, todayKey()))
</script>

<template>
  <main class="page">
    <header class="period">
      <a href="#/books/all" class="back" :aria-label="t.books.mine"><Icon name="back" /></a>
      <div v-if="book" class="named"><h1>{{ book.title }}</h1><p v-if="book.author">{{ book.author }}</p></div>
      <button v-if="book" class="bell" :aria-label="t.books.edit" @click="editing = true"><Icon name="edit" /></button>
    </header>
    <p v-if="!book" class="none">{{ t.books.notFound }}</p>
    <template v-else>
      <div class="about">
        <BookFan :book="book" />
        <div>
          <b>{{ say(t.books.at, book.unit, place) }}</b>
          <small v-if="book.total">{{ say(t.books.of, book.unit, book.total) }}</small>
          <small v-if="book.state === 'reading'">{{ todayText(book) }}</small>
        </div>
      </div>
      <div v-if="book.note" class="place-card">
        <small>{{ book.noteAt === place ? t.books.whereStopped : say(t.books.noteFrom, book.unit, book.noteAt ?? 0) }}</small><p>{{ book.note }}</p>
      </div>
      <button v-if="book.state === 'reading'" class="stop" @click="updating = true">{{ updateText(book) }}</button>
      <button v-else-if="book.state === 'finished'" class="stop" @click="showToast(t.books.startedToast, readAgain(book, todayKey()))">{{ t.books.again }}</button>
      <button v-else class="stop" @click="start">{{ book.state === 'next' ? t.books.startReading : t.books.goOn }}</button>
      <ul class="facts">
        <li v-if="ends"><span>{{ t.books.atPace }}</span><b>{{ dateText(ends) }}</b></li>
        <li v-if="!book.total"><span>{{ book.unit === 'page' ? t.books.total : t.books.length }}</span><button class="quiet" @click="editing = true">{{ t.books.addTotal }}</button></li>
        <li><span>{{ t.books.target }}</span><button class="quiet" @click="editing = true">{{ book.target ? amountText(book, book.target) : t.books.setTarget }}</button></li>
        <li v-if="book.startedOn"><span>{{ t.books.started }}</span><b>{{ dateText(book.startedOn) }}</b></li>
        <li v-if="finishedOn(book)"><span>{{ t.books.finishedDay }}</span><b>{{ dateText(finishedOn(book)!) }}</b></li>
      </ul>
      <section>
        <h2>{{ t.books.notes }}</h2>
        <p v-if="!notes.length" class="lead">{{ t.books.noNotes }}</p>
        <ul class="book-notes">
          <li v-for="n in notes" :key="n.id">
            <button @click="noting = n"><Icon name="edit" /><span :class="{ quote: n.quote }">{{ n.text }}</span><small v-if="n.at">{{ say(t.books.at, book.unit, n.at) }}</small></button>
          </li>
        </ul>
        <button class="quiet fill" @click="noting = true">{{ t.books.addNote }}</button>
      </section>
      <section v-if="book.state === 'reading'" class="actions">
        <button @click="showToast(t.books.finishedToast, finishBook(book, todayKey()))">{{ t.books.finish }}</button>
        <button class="quiet" @click="showToast(t.books.asideToast, putAside(book))">{{ t.books.putAside }}</button>
      </section>
      <BookStopSheet v-if="updating" :id="id" @close="updating = false" />
      <BookEditSheet v-if="editing" :book="book" @close="editing = false" />
      <BookNoteSheet v-if="noting" :book="book" :note="noting === true ? undefined : noting" @close="noting = undefined" />
    </template>
  </main>
</template>
