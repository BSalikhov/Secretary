<script setup lang="ts">
import { computed, ref } from 'vue'
import { books, finishedOn, reorderNext, type Book } from '../lib/books'
import { t } from '../lib/i18n'
import BackLink from './BackLink.vue'
import BookRow from './BookRow.vue'
import BookStopSheet from './BookStopSheet.vue'
import Icon from './Icon.vue'
import { quickAddOpen } from './state'
import { useSort } from './useSort'

const of = (state: Book['state']) => books().filter(b => b.state === state)
const next = computed(() => of('next'))
const { held, grab, nudge, offset } = useSort(() => next.value.map(b => b.id), (from, to) => reorderNext(next.value, from, to))
const finished = computed(() => of('finished').sort((a, b) => (finishedOn(a) ?? '') < (finishedOn(b) ?? '') ? 1 : -1))
const updating = ref('')
</script>

<template>
  <main class="page">
    <header class="period"><BackLink /><h1>{{ t.books.mine }}</h1></header>
    <div v-if="!books().length" class="first">
      <p class="lead">{{ t.books.nothingHere }}</p>
      <button @click="quickAddOpen = true">{{ t.books.addBook }}</button>
    </div>
    <section v-if="of('reading').length">
      <h2>{{ t.books.reading }}</h2>
      <ul class="books"><BookRow v-for="b in of('reading')" :key="b.id" :book="b" @update="updating = b.id" /></ul>
    </section>
    <section v-if="next.length">
      <h2>{{ t.books.upNext }}</h2>
      <ul class="books" :class="{ sorting: held !== undefined }">
        <BookRow v-for="(b, n) in next" :key="b.id" :book="b" :class="{ held: held === n }" :style="offset(n)">
          <button v-if="next.length > 1" class="grip" :aria-label="t.reorder(b.title, n + 1, next.length)" aria-keyshortcuts="ArrowUp ArrowDown"
            @pointerdown="grab($event, n)" @keydown.up.prevent="nudge($event, n, n - 1)" @keydown.down.prevent="nudge($event, n, n + 1)"><Icon name="grip" /></button>
        </BookRow>
      </ul>
    </section>
    <section v-if="of('aside').length">
      <h2>{{ t.books.aside }}</h2>
      <ul class="books"><BookRow v-for="b in of('aside')" :key="b.id" :book="b" /></ul>
    </section>
    <section v-if="finished.length">
      <h2>{{ t.books.finished }}</h2>
      <ul class="books"><BookRow v-for="b in finished" :key="b.id" :book="b" /></ul>
    </section>
    <BookStopSheet v-if="updating" :id="updating" @close="updating = ''" />
  </main>
</template>
