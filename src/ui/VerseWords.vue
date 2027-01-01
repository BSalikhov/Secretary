<script setup lang="ts">
// A verse in Arabic: each word as its outline, coloured by the rules of recitation. Words are drawn when they come near the screen;
// until then they keep their place. The same verse is there as text for screen readers, and shown instead if there are no outlines.
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { drawWord, lineUp, rulesAt, shapes } from '../lib/quranTexts'

const { text, colours = '' } = defineProps<{ text: string; /** The verse's line of colours. */ colours?: string }>()
const root = ref<HTMLElement>(), near = ref(typeof IntersectionObserver !== 'function')
let watcher: IntersectionObserver | undefined
onMounted(() => {
  if (near.value) return
  watcher = new IntersectionObserver(seen => { if (seen.some(e => e.isIntersecting)) { near.value = true; watcher!.disconnect() } }, { rootMargin: '1500px 0px' })
  watcher.observe(root.value!)
})
onBeforeUnmount(() => watcher?.disconnect())
const pieces = computed(() => lineUp(text))
const words = computed(() => {
  if (!shapes.value) return undefined
  const rules = rulesAt(colours), out: { width: number; paths: { rule: string; d: string }[]; last: boolean }[] = []
  let at = 0
  for (const { text: piece, whole, last } of pieces.value) {
    for (const w of whole ? [piece] : piece.split(' ')) {
      const drawn = w ? drawWord(shapes.value, w, rules, at) : undefined
      if (w && !drawn) return undefined
      if (drawn) out.push({ ...drawn, last: !!last })
      at += w.length + (whole ? 0 : 1)
    }
    if (!whole) at--
  }
  return out
})
</script>

<template>
  <span ref="root" class="verse-words"><template v-if="words"><span class="said">{{ text }}</span><template v-for="(w, i) in words" :key="i"><span v-if="w.last" class="stay"><svg class="word" :viewBox="`0 -1000 ${w.width} 1000`" :style="{ width: `${w.width / 1000}em` }" aria-hidden="true"><template v-if="near"><path v-for="p in w.paths" :key="p.rule" :class="p.rule ? `on ${p.rule}` : undefined" :d="p.d" /></template></svg><slot /></span><template v-else><svg class="word" :viewBox="`0 -1000 ${w.width} 1000`" :style="{ width: `${w.width / 1000}em` }" aria-hidden="true"><template v-if="near"><path v-for="p in w.paths" :key="p.rule" :class="p.rule ? `on ${p.rule}` : undefined" :d="p.d" /></template></svg>{{ ' ' }}</template></template></template><template v-for="(p, i) in pieces" v-else :key="i"><template v-if="!p.whole">{{ p.text }}</template><span v-else class="stay as-text">{{ p.text }}<slot v-if="p.last" /></span></template></span>
</template>
