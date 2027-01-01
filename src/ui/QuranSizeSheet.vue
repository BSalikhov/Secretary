<script setup lang="ts">
import { t } from '../lib/i18n'
import Icon from './Icon.vue'
import Sheet from './Sheet.vue'
import { LAST_STEP, setLook, textLook } from './useQuran'

const emit = defineEmits<{ close: []; change: [] }>()
function step(by: number) {
  const { tab } = textLook.value
  setLook({ [tab]: textLook.value[tab] + by })
  emit('change')
}
</script>

<template>
  <Sheet :title="t.quran.textLook" @close="emit('close')">
    <p class="label">{{ t.quran.textSize }}</p>
    <div class="sizes">
      <button class="quiet" :aria-label="t.quran.smaller" :disabled="!textLook[textLook.tab]" @click="step(-1)"><Icon name="minus" /></button>
      <div class="steps-of" aria-hidden="true"><i v-for="n in LAST_STEP + 1" :key="n" :class="{ on: n - 1 <= textLook[textLook.tab] }" /></div>
      <button class="quiet" :aria-label="t.quran.larger" :disabled="textLook[textLook.tab] === LAST_STEP" @click="step(1)"><Icon name="plus" /></button>
    </div>
    <label v-if="textLook.tab === 'arabic'" class="switch">{{ t.quran.colours.show }}<input type="checkbox" :checked="textLook.colours" @change="setLook({ colours: !textLook.colours })"></label>
  </Sheet>
</template>
