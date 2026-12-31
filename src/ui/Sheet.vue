<script setup lang="ts">
// A dialog that rises from the bottom on phones and sits in the centre on wide screens.
import { onBeforeUnmount, onMounted, ref, useId } from 'vue'
import { t } from '../lib/i18n'

defineProps<{ title: string; closeLabel?: string }>()
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()
const keyboard = ref(0)
const id = useId()

// iPhones lay the keyboard over the page, so the sheet has to move up by its height.
function measure() {
  const v = window.visualViewport
  if (v) keyboard.value = Math.max(0, window.innerHeight - v.height - v.offsetTop)
}
onMounted(() => {
  dialog.value!.showModal()
  window.visualViewport?.addEventListener('resize', measure)
})
onBeforeUnmount(() => window.visualViewport?.removeEventListener('resize', measure))
</script>

<template>
  <dialog ref="dialog" class="sheet" :aria-labelledby="id" :style="{ '--keyboard': `${keyboard}px` }"
    @close="emit('close')" @click.self="dialog!.close()">
    <div class="sheet-body">
      <header>
        <h2 :id="id">{{ title }}</h2>
        <button type="button" class="plain-button" @click="dialog!.close()">{{ closeLabel ?? t.close }}</button>
      </header>
      <slot />
    </div>
  </dialog>
</template>
