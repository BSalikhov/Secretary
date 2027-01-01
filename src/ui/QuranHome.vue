<script setup lang="ts">
import { computed, ref } from 'vue'
import { keyOf } from '../lib/dates'
import { t } from '../lib/i18n'
import { findSurahs, findVerse, partShare, place, plan, readUpTo, startAgain, todaysPart } from '../lib/quran'
import { COUNTS, NAMES, PARTS, partOf, VERSES } from '../lib/quranMap'
import BackLink from './BackLink.vue'
import Icon from './Icon.vue'
import Shamsa from './Shamsa.vue'
import { now, showToast } from './state'
import { goOnLink, linkTo, markRead, nameOf, placeText, todayWords } from './useQuran'

const list = ref<'surahs' | 'parts'>('surahs'), search = ref('')
const here = computed(place)
const read = computed(readUpTo)
const today = computed(todayWords)
const over = computed(() => !!plan() && todaysPart(keyOf('day', now.value))?.state === 'over')
const found = computed(() => findSurahs(search.value)), verse = computed(() => findVerse(search.value))
/** They have gone a little further than they marked. A jump far ahead is a visit to another surah. */
const ahead = computed(() => here.value && here.value.at > read.value + 1 && partOf(here.value.at) - partOf(Math.min(VERSES, read.value + 1)) <= 1 && (read.value || plan()) ? here.value.at : undefined)
const again = () => showToast(t.value.quran.againToast, startAgain())
const percent = (n: number) => Math.floor(partShare(n) * 100)
</script>

<template>
  <main class="today">
    <header class="sky">
      <div class="title"><BackLink /><h1>{{ t.quran.title }}</h1></div>
      <div class="prayer-dial shamsa-dial">
        <Shamsa :at="here?.at" :today="today" />
        <p class="middle"><span>{{ t.quran.partWord }}</span><b>{{ partOf(here?.at ?? 1) }}</b><span>{{ t.quran.ofParts }}</span></p>
      </div>
      <div class="now-book">
        <h2>{{ read >= VERSES ? t.quran.whole : here ? placeText(here.at) : t.quran.invite }}</h2>
        <p v-if="!here">{{ t.quran.startLead }}</p>
        <template v-if="today">
          <p class="did">{{ today.done ? t.quran.doneToday : today.title }}</p>
          <p v-if="!today.done">{{ today.upTo }}</p>
        </template>
        <p v-else-if="over"><a href="#/quran/plan">{{ t.quran.planOver }}</a></p>
      </div>
      <button v-if="read >= VERSES" class="stop" @click="again">{{ t.quran.again }}</button>
      <a v-else class="button stop" :href="goOnLink()">{{ here ? t.quran.goOn : t.quran.start }}</a>
      <a v-if="read && read < VERSES && read + 1 !== here?.at && read !== here?.at" class="forgotten read-to" :href="linkTo(read + 1)"><span>{{ t.quran.readUpTo(placeText(read)) }}</span><Icon name="next" /></a>
    </header>
    <div class="lists">
      <div v-if="ahead" class="open-days">
        <p>{{ t.quran.askRead(placeText(ahead)) }}</p>
        <button @click="markRead(ahead - 1)">{{ t.quran.yesRead }}</button>
      </div>
      <div class="tabs" role="tablist">
        <button role="tab" :aria-selected="list === 'surahs'" @click="list = 'surahs'">{{ t.quran.surahs }}</button>
        <button role="tab" :aria-selected="list === 'parts'" @click="list = 'parts'">{{ t.quran.parts }}</button>
      </div>
      <template v-if="list === 'surahs'">
        <label class="look-up"><Icon name="search" /><input v-model="search" type="search" :aria-label="t.quran.search" :placeholder="t.quran.search" autocomplete="off" autocorrect="off" spellcheck="false"></label>
        <a v-if="verse" class="button quiet fill" :href="linkTo(verse)">{{ t.quran.goTo(placeText(verse)) }}</a>
        <p v-else-if="!found.length" class="lead" role="status">{{ t.quran.nothingFound }}</p>
        <ul class="suras">
          <li v-for="n in verse ? [] : found" :key="n">
            <a :href="`#/quran/surah/${n}`"><span class="no">{{ n }}</span><span class="named"><b>{{ nameOf(n) }}</b> <small>{{ t.quran.verses(COUNTS[n - 1]!) }}</small></span> <span class="ar" lang="ar" dir="rtl" aria-hidden="true">{{ NAMES.ar[n - 1] }}</span></a>
          </li>
        </ul>
      </template>
      <ul v-else class="suras">
        <li v-for="(from, i) in PARTS" :key="i">
          <a :href="`#/quran/part/${i + 1}`"><span class="no" aria-hidden="true" :class="{ whole: percent(i + 1) === 100 }"><Icon v-if="percent(i + 1) === 100" name="check" /><template v-else>{{ i + 1 }}</template></span>
            <span class="named"><b>{{ t.quran.part(i + 1) }}</b> <small>{{ t.quran.partFrom(placeText(from)) }}</small></span> <small v-if="percent(i + 1)" class="share">{{ percent(i + 1) === 100 ? t.quran.partRead : t.quran.shareRead(percent(i + 1)) }}</small></a>
        </li>
      </ul>
      <section class="sources">
        <h2>{{ t.quran.texts }}</h2>
        <p>{{ t.quran.arabicFrom }} <a href="https://tanzil.net" target="_blank" rel="noopener">Tanzil Project, tanzil.net</a> (© 2007–2027, CC BY 3.0). {{ t.quran.arabicTerms }}</p>
        <p>{{ t.quran.translationFrom }} <a href="https://quranenc.com/uz/browse/uzbek_mansour" target="_blank" rel="noopener">QuranEnc.com</a>. {{ t.quran.translationTerms }}</p>
        <p>{{ t.quran.rulesFrom }} <a href="https://github.com/quran-ws/quran-tajweed" target="_blank" rel="noopener">Quranpedia, Quran.ws</a> (CC BY 4.0). {{ t.quran.colours.lead }}</p>
      </section>
    </div>
  </main>
</template>
