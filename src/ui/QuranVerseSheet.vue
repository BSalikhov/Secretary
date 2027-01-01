<script setup lang="ts">
// One verse: the same verse in the other text, and what can be done with it.
import { onMounted } from 'vue'
import { t } from '../lib/i18n'
import { isSaved } from '../lib/quran'
import { arabic, colours, loadArabic, loadColours, loadShapes, loadTranslation, translation } from '../lib/quranTexts'
import Sheet from './Sheet.vue'
import VerseWords from './VerseWords.vue'
import { markRead, placeText, switchSaved, textLook } from './useQuran'

const { at, other } = defineProps<{ at: number; other: 'arabic' | 'translation' }>()
const emit = defineEmits<{ close: [] }>()
// Without internet the buttons still work.
onMounted(() => void (other === 'arabic' ? Promise.all([loadArabic(), loadShapes(), loadColours()]) : loadTranslation()).catch(() => {}))
const act = (f: (at: number) => void) => { f(at); emit('close') }
</script>

<template>
  <Sheet :title="placeText(at)" @close="emit('close')">
    <p v-if="other === 'arabic'" class="other ar" lang="ar" dir="rtl"><VerseWords v-if="arabic" :text="arabic.verses[at - 1]!" :colours="textLook.colours ? colours?.[at - 1] : undefined" /></p>
    <div v-else-if="translation" class="other" lang="uz-Cyrl"><p>{{ translation[at - 1]!.text }}</p><p v-if="translation[at - 1]!.note" class="foot">{{ translation[at - 1]!.note }}</p></div>
    <div class="finish both">
      <button @click="act(markRead)">{{ t.quran.readToHere }}</button>
      <button class="quiet" @click="act(switchSaved)">{{ isSaved(at) ? t.quran.removeVerse : t.quran.saveVerse }}</button>
    </div>
  </Sheet>
</template>
