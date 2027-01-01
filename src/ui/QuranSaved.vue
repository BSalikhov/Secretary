<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import { t } from '../lib/i18n'
import { savedVerses } from '../lib/quran'
import { arabic, loadArabic, loadShapes, loadTranslation, translation } from '../lib/quranTexts'
import BackLink from './BackLink.vue'
import Icon from './Icon.vue'
import VerseWords from './VerseWords.vue'
import { linkTo, placeText, switchSaved, textLook } from './useQuran'

const verses = computed(savedVerses)
const inArabic = computed(() => textLook.value.tab === 'arabic')
watchEffect(() => { if (verses.value.length) void (inArabic.value ? Promise.all([loadArabic(), loadShapes()]) : loadTranslation()).catch(() => { /* The list works without the text. */ }) })
</script>

<template>
  <main class="page">
    <header class="period"><BackLink /><h1>{{ t.quran.saved }}</h1></header>
    <p v-if="!verses.length" class="lead first">{{ t.quran.noneSaved }}</p>
    <ul class="saved-verses">
      <li v-for="at in verses" :key="at">
        <a :href="linkTo(at)"><b>{{ placeText(at) }}</b>
          <span v-if="inArabic" class="quoted ar" lang="ar" dir="rtl"><VerseWords v-if="arabic" :text="arabic.verses[at - 1]!" /></span><span v-else class="quoted" lang="uz-Cyrl">{{ translation?.[at - 1]!.text }}</span></a>
        <button class="plain-button" :aria-label="t.quran.removeVerse" @click="switchSaved(at)"><Icon name="cross" /></button>
      </li>
    </ul>
  </main>
</template>
