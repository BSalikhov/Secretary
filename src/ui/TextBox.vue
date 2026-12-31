<script setup lang="ts">
import { useId } from 'vue'

defineProps<{ label: string; hint?: string }>()
const text = defineModel<string>({ default: '' })
const id = useId()
</script>

<template>
  <div class="text">
    <label :for="id">{{ label }}</label>
    <small v-if="hint" :id="`${id}-hint`">{{ hint }}</small>
    <!-- .grow copies the text, so the box is as tall as what is written in it. -->
    <span class="grow" :data-value="text">
      <textarea :id="id" :value="text" rows="2" :aria-describedby="hint ? `${id}-hint` : undefined"
        @input="text = ($event.target as HTMLTextAreaElement).value" />
    </span>
  </div>
</template>
