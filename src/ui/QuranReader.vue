<script setup lang="ts">
// A surah or a part, in Arabic or in translation. The verse at the top of the screen is the place, and is kept by itself.
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { t } from '../lib/i18n'
import { readUpTo, savedVerses, savePlace, type By } from '../lib/quran'
import { COUNTS, numberOf, PARTS, partRange, surahOf, surahRange } from '../lib/quranMap'
import { arabic, colours, loadArabic, loadColours, loadShapes, loadTranslation, RULES, shapes, translation } from '../lib/quranTexts'
import Icon from './Icon.vue'
import QuranRulesSheet from './QuranRulesSheet.vue'
import QuranSizeSheet from './QuranSizeSheet.vue'
import QuranVerseSheet from './QuranVerseSheet.vue'
import RulesKey from './RulesKey.vue'
import SurahBand from './SurahBand.vue'
import VerseSign from './VerseSign.vue'
import VerseWords from './VerseWords.vue'
import { linkTo, markRead, nameOf, placeText, rereadLook, setLook, textLook } from './useQuran'

const { by, n, at } = defineProps<{ by: By; n: number; at?: number }>()
rereadLook()
const range = computed(() => by === 'surah' ? surahRange(n) : partRange(n))
/** The verses, one group for each surah. */
const groups = computed(() => {
  const [from, to] = range.value, out: { surah: number; whole: boolean; verses: number[] }[] = []
  for (let v = from; v <= to; v++) {
    const surah = surahOf(v)
    if (out.at(-1)?.surah !== surah) out.push({ surah, whole: numberOf(v) === 1, verses: [] })
    out.at(-1)!.verses.push(v)
  }
  return out
})
const tab = computed(() => textLook.value.tab)
const ready = ref(false), failed = ref(false), chosen = ref(0), sizing = ref(false), legend = ref(false), notes = ref(new Set<number>())
const saved = computed(() => new Set(savedVerses())), read = computed(readUpTo)
const firstTime = computed(() => !read.value && !saved.value.size)
const text = ref<HTMLElement>(), bar = ref<HTMLElement>()

/** A translation with its marks of notes apart, to make them buttons. */
const pieces = (v: number) => translation.value![v - 1]!.text.split(/(\[\d+\])/)

const coloured = computed(() => tab.value === 'arabic' && textLook.value.colours && !!shapes.value)
const coloursAt = (v: number) => coloured.value ? colours.value?.[v - 1] : undefined
/** The basmala before a surah is coloured as the first verse, when it is written the same. */
const openingColours = (s: string) => s === arabic.value?.verses[0] ? coloursAt(1) : undefined

// Keeping the place
let here = at ?? range.value[0], left = false, timer: ReturnType<typeof setTimeout> | undefined
const line = () => (bar.value?.getBoundingClientRect().bottom ?? 0) + 6
/** The same when the bar is held at the top, as it will be after scrolling. */
const stuck = () => bar.value ? bar.value.offsetHeight + (parseFloat(getComputedStyle(bar.value).top) || 0) : 0
/** The first verse that ends below the bar. */
function topVerse() {
  const all = text.value?.querySelectorAll<HTMLElement>('[data-at]')
  if (!all?.length) return here
  const edge = line()
  let low = 0, high = all.length - 1
  while (low < high) { const mid = (low + high) >> 1; if (all[mid]!.getBoundingClientRect().bottom > edge) high = mid; else low = mid + 1 }
  return Number(all[low]!.dataset.at)
}
function keep() {
  if (timer === undefined) return
  clearTimeout(timer)
  timer = undefined
  savePlace(here, by)
  // Without it, a reload would go back to where this page was opened.
  if (location.hash.startsWith(`#/quran/${by}/${n}`)) history.replaceState(history.state, '', linkTo(here, by))
}
/** Where the app itself scrolled to. Verses share lines, so reading the place back from there would creep up the page. */
let still = -1
function scrolled() {
  if (!ready.value || Math.abs(scrollY - still) < 3 || document.querySelector('dialog[open]')) return
  still = -1
  here = topVerse()
  clearTimeout(timer)
  timer = setTimeout(keep, 600)
}
async function show(v: number) {
  await nextTick()
  const el = text.value?.querySelector(`[data-at="${v}"]`), box = el?.getClientRects()[0]
  // The beginning is shown with its title.
  if (v === range.value[0] || !box) scrollTo(0, 0)
  else scrollTo(0, box.top + scrollY - stuck() - 10)
  still = scrollY
  here = v
}
async function open(v: number) {
  failed.value = ready.value = false
  try {
    await Promise.all(tab.value === 'arabic' ? [loadArabic(), font('Amiri Quran', 'بِسْمِ'), extra(loadShapes()), extra(loadColours())] : [loadTranslation(), font('Literata Variable', 'Қуръон')])
    if (left) return
    ready.value = true
    await show(v)
  } catch { failed.value = true }
}
/** Without the outlines or the colours the text is still there, in one colour. */
const extra = (p: Promise<void>) => p.catch(() => {})
/** Lines move when the font arrives, so the place is looked for after it. */
const font = (name: string, letters: string) => Promise.race([document.fonts?.load(`20px "${name}"`, letters).catch(() => {}), new Promise(r => setTimeout(r, document.fonts ? 3000 : 0))])
function switchTo(next: typeof tab.value) {
  if (next === tab.value) return
  const v = here
  setLook({ tab: next })
  void open(v)
}
const hidden = () => { if (document.visibilityState === 'hidden') keep() }
onMounted(async () => {
  addEventListener('scroll', scrolled, { passive: true })
  addEventListener('pagehide', keep)
  document.addEventListener('visibilitychange', hidden)
  await open(here)
  // They may have left while the text was loading.
  if (left) return
  // Someone who stays where the page opened has a place too.
  timer ??= setTimeout(keep, 5000)
})
onBeforeUnmount(() => {
  left = true
  removeEventListener('scroll', scrolled)
  removeEventListener('pagehide', keep)
  document.removeEventListener('visibilitychange', hidden)
  // A page that was left at once is not a place.
  if (here !== range.value[0]) keep(); else clearTimeout(timer)
})

function tapped(e: MouseEvent) {
  if (getSelection()?.toString()) return
  const v = (e.target as HTMLElement).closest<HTMLElement>('[data-at]')?.dataset.at
  if (v) chosen.value = Number(v)
}
function note(v: number) {
  const open = new Set(notes.value)
  if (!open.delete(v)) open.add(v)
  notes.value = open
}
const resized = () => void show(here)
const title = (m: number) => by === 'surah' ? nameOf(m) : t.value.quran.part(m)
const marks = (v: number) => ({ upto: v === read.value, kept: saved.value.has(v) })
</script>

<template>
  <main class="page reader" :class="tab" :style="{ '--step': textLook[tab] }">
    <header class="period">
      <a href="#/quran" class="back list-link" :aria-label="t.quran.backToList"><Icon name="back" /></a>
      <div class="heading">
        <div><h1>{{ title(n) }}</h1><p>{{ by === 'surah' ? `${t.quran.surahNo(n)}, ${t.quran.verses(COUNTS[n - 1]!)}` : t.quran.partFrom(placeText(range[0])) }}</p></div>
        <nav class="pager">
          <a v-if="n > 1" :href="`#/quran/${by}/${n - 1}`" :aria-label="by === 'surah' ? t.quran.previousSurah : t.quran.previousPart"><Icon name="previous" /></a>
          <a v-if="n < (by === 'surah' ? 114 : PARTS.length)" :href="`#/quran/${by}/${n + 1}`" :aria-label="by === 'surah' ? t.quran.nextSurah : t.quran.nextPart"><Icon name="next" /></a>
        </nav>
      </div>
    </header>
    <div ref="bar" class="reader-bar">
      <div class="tabs" role="tablist">
        <button role="tab" :aria-selected="tab === 'arabic'" @click="switchTo('arabic')">{{ t.quran.arabic }}</button>
        <button role="tab" :aria-selected="tab === 'translation'" @click="switchTo('translation')">{{ t.quran.translation }}</button>
      </div>
      <button class="size" :aria-label="t.quran.textLook" @click="sizing = true"><Icon name="size" /></button>
    </div>
    <div v-if="failed" class="error" role="alert"><p>{{ t.quran.loadFailed }}</p><button @click="open(here)">{{ t.quran.tryAgain }}</button></div>
    <p v-else-if="!ready" class="lead" role="status">{{ t.quran.loading }}</p>
    <template v-else>
      <button v-if="coloured" class="what-colours" @click="legend = true"><span aria-hidden="true"><i v-for="r in RULES" :key="r" :class="`rule ${r}`" /></span>{{ t.quran.colours.what }}</button>
      <p v-if="firstTime" class="tip">{{ t.quran.tip }}</p>
      <!-- Each verse also has its own button, for the keyboard. -->
      <div ref="text" class="verses" @click="tapped">
        <template v-for="g in groups" :key="g.surah">
          <SurahBand v-if="g.whole || by === 'part'" :surah="g.surah" :named="by === 'part'" />
          <p v-if="g.whole && arabic?.openings[g.surah - 1] && tab === 'arabic'" class="opening ar" lang="ar" dir="rtl"><VerseWords :text="arabic.openings[g.surah - 1]!" :colours="openingColours(arabic.openings[g.surah - 1]!)" /></p>
          <p v-if="tab === 'arabic'" class="ar flow" lang="ar" dir="rtl">
            <template v-for="v in g.verses" :key="v"><span :data-at="v" :class="marks(v)"><VerseWords :text="arabic!.verses[v - 1]!" :colours="coloursAt(v)"><button class="sign" :aria-label="t.quran.verseShort(numberOf(v))"><VerseSign :n="numberOf(v)" /></button></VerseWords></span>{{ ' ' }}</template>
          </p>
          <ol v-else class="meanings">
            <li v-for="v in g.verses" :key="v" :data-at="v" :class="marks(v)">
              <button class="no" :aria-label="t.quran.verseShort(numberOf(v))">{{ numberOf(v) }}</button>
              <div><p class="meaning" lang="uz-Cyrl"><template v-for="(s, i) in pieces(v)" :key="i"><button v-if="i % 2" class="mark" :aria-label="t.quran.note" :aria-expanded="notes.has(v)" @click.stop="note(v)">{{ s }}</button><template v-else>{{ s }}</template></template></p>
                <p v-if="notes.has(v)" class="foot" lang="uz-Cyrl" @click.stop>{{ translation![v - 1]!.note }}</p></div>
            </li>
          </ol>
        </template>
      </div>
      <div v-if="coloured" class="key-at-end"><RulesKey /></div>
      <div class="open-days ending">
        <p>{{ by === 'surah' ? t.quran.endOfSurah(nameOf(n)) : t.quran.endOfPart(n) }}</p>
        <div class="actions">
          <button v-if="read < range[1]" class="read-here" @click="markRead(range[1])">{{ t.quran.readToHere }}</button>
          <a v-if="n < (by === 'surah' ? 114 : PARTS.length)" class="button quiet" :href="`#/quran/${by}/${n + 1}`">{{ t.quran.next(title(n + 1)) }}</a>
        </div>
      </div>
      <p class="credit"><a v-if="tab === 'arabic'" href="https://tanzil.net" target="_blank" rel="noopener">Tanzil Project, tanzil.net</a><a v-else href="https://quranenc.com/uz/browse/uzbek_mansour" target="_blank" rel="noopener">Alouddin Mansur, QuranEnc.com, 1.0.1</a></p>
    </template>
    <QuranVerseSheet v-if="chosen" :at="chosen" :other="tab === 'arabic' ? 'translation' : 'arabic'" @close="chosen = 0" />
    <QuranRulesSheet v-if="legend" @close="legend = false" />
    <QuranSizeSheet v-if="sizing" @change="resized" @close="sizing = false" />
  </main>
</template>
