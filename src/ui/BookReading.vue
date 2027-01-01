<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { books, currentBook, didRead, finishBook, placeIn } from '../lib/books'
import { clock, say } from '../lib/bookText'
import { label, rangeOf, shift } from '../lib/dates'
import { t } from '../lib/i18n'
import { checkReminders, readingState } from '../lib/reminders'
import BackLink from './BackLink.vue'
import BookEditSheet from './BookEditSheet.vue'
import BookFan from './BookFan.vue'
import BookRow from './BookRow.vue'
import BookStopSheet from './BookStopSheet.vue'
import Icon from './Icon.vue'
import { quickAddOpen, showToast } from './state'
import { todayKey, todayText, updateText } from './useBook'

const book = computed(currentBook)
const place = computed(() => book.value ? placeIn(book.value) : 0)
const others = computed(() => books().filter(b => b.state === 'reading' && b.id !== book.value?.id))
const next = computed(() => books().filter(b => b.state === 'next'))
const week = computed(() => Array.from({ length: 7 }, (_, i) => {
  const key = shift('day', todayKey(), i - 6), date = rangeOf('day', key)[0]
  return { key, number: date.getDate(), name: t.value.weekdays[(date.getDay() + 6) % 7]!, read: didRead(key) }
}))
const updating = ref(''), editing = ref(false)
const finish = () => showToast(t.value.books.finishedToast, finishBook(book.value!, todayKey()))
onMounted(() => void checkReminders())
</script>

<template>
  <main class="today">
    <header class="sky">
      <div class="title"><BackLink /><h1>{{ t.books.reading }}</h1>
        <a href="#/books/reminder" class="bell" :class="{ on: readingState === 'on' }" :aria-label="t.books.remind.title"><Icon name="bell" /></a>
      </div>
      <div class="prayer-dial book-dial">
        <BookFan :book="book" />
        <p v-if="book" class="middle">
          <span>{{ t.books.ring[book.unit] }}</span><b>{{ book.unit === 'minute' ? clock(place) : book.unit === 'percent' ? `${place}%` : place }}</b>
          <span v-if="book.total">{{ say(t.books.of, book.unit, book.total) }}</span>
        </p>
      </div>
      <template v-if="book">
        <div class="now-book">
          <h2><a :href="`#/books/book/${book.id}`">{{ book.title }}</a></h2>
          <p v-if="book.author">{{ book.author }}</p>
          <p v-if="book.note" class="stopped"><small>{{ book.noteAt === place ? t.books.whereStopped : say(t.books.noteFrom, book.unit, book.noteAt ?? 0) }}</small><span>{{ book.note }}</span></p>
          <p class="did">{{ todayText(book) }}</p>
          <button v-if="!book.total" class="plain-button" @click="editing = true">{{ t.books.addTotal }}</button>
        </div>
        <button class="stop" @click="updating = book.id">{{ updateText(book) }}</button>
      </template>
      <template v-else>
        <div class="now-book"><h2>{{ books().length ? t.books.noneNow : t.books.empty }}</h2><p>{{ t.books.emptyLead }}</p></div>
        <button class="stop" @click="quickAddOpen = true">{{ t.books.addBook }}</button>
      </template>
    </header>
    <div class="lists">
      <div v-if="book?.total && place >= book.total" class="open-days">
        <p>{{ t.books.atEnd }}</p>
        <button @click="finish">{{ t.books.finish }}</button>
      </div>
      <section v-if="others.length">
        <h2>{{ t.books.alsoReading }}</h2>
        <ul class="books"><BookRow v-for="b in others" :key="b.id" :book="b" @update="updating = b.id" /></ul>
      </section>
      <section v-if="books().length">
        <h2>{{ t.books.lastSeven }}</h2>
        <p class="lead">{{ t.books.daysOfSeven(week.filter(d => d.read).length) }}</p>
        <div class="week rings read-days">
          <a v-for="d in week" :key="d.key" class="day disk" :class="{ yes: d.read }" href="#/books/days" :aria-current="d.key === todayKey() ? 'date' : undefined"
            :aria-label="d.read ? t.books.dayRead(label('day', d.key)) : t.books.dayNot(label('day', d.key))"><span>{{ d.name }}</span><i><b>{{ d.number }}</b></i></a>
        </div>
      </section>
      <section v-if="next.length">
        <h2>{{ t.books.upNext }}</h2>
        <ul class="books"><BookRow v-for="b in next.slice(0, 3)" :key="b.id" :book="b" /></ul>
        <a class="button quiet fill" href="#/books/all">{{ t.books.seeAll }}</a>
      </section>
    </div>
    <BookStopSheet v-if="updating" :id="updating" @close="updating = ''" />
    <BookEditSheet v-if="editing && book" :book="book" @close="editing = false" />
  </main>
</template>
