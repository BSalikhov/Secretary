<script setup lang="ts">
import { ref } from 'vue'
import { AREAS, type Item } from '../lib/items'
import EditSheet from './EditSheet.vue'
import Icon from './Icon.vue'

/** An item's name in a plain list. Tapping it opens the item for editing. */
defineProps<{ item: Item }>()
const open = ref(false)
</script>

<template>
  <button class="entry" :aria-label="`Edit ${item.title}`" aria-haspopup="dialog" @click="open = true">
    <Icon name="edit" />
    <span>{{ item.title }}</span>
    <small v-if="item.area">{{ AREAS[item.area] }}</small>
  </button>
  <EditSheet v-if="open" :item="item" @close="open = false" />
</template>
