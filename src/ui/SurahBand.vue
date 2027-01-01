<script setup lang="ts">
// The band that opens a surah, as in printed mushafs: its name, its number on one side and its verses on the other.
import { useId } from 'vue'
import { COUNTS, NAMES } from '../lib/quranMap'
import { arabicNumber, nameOf } from './useQuran'

defineProps<{ surah: number; /** Also in the person's language, where the page's title doesn't say it. */ named?: boolean }>()
const id = useId()
// Two squares make the eight-pointed star that the pattern repeats.
const STAR = 'M12 2 15 9 22 12 15 15 12 22 9 15 2 12 9 9zM5 5 19 19M19 5 5 19'
</script>

<template>
  <h2 class="band" dir="rtl">
    <svg aria-hidden="true"><pattern :id="id" width="24" height="24" patternUnits="userSpaceOnUse" y="4"><path :d="STAR" /></pattern><rect width="100%" height="100%" :fill="`url(#${id})`" /></svg>
    <span class="roundel" aria-hidden="true"><b>{{ arabicNumber(surah) }}</b></span>
    <span class="plaque"><span class="ar" lang="ar" aria-hidden="true">سورة {{ NAMES.ar[surah - 1] }}</span><small dir="auto" :class="{ said: !named }">{{ nameOf(surah) }}</small></span>
    <span class="roundel" aria-hidden="true"><b>{{ arabicNumber(COUNTS[surah - 1]!) }}</b></span>
  </h2>
</template>
