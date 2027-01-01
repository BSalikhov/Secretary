<script setup lang="ts">
import { computed } from 'vue'
import FplClub from './FplClub.vue'
import Icon from './Icon.vue'
import { player } from './useFpl'

const { id } = defineProps<{ id: number; note: string; number?: string }>()
const p = computed(() => player(id))
</script>

<template>
  <button v-if="p" type="button" class="person" :aria-label="[p.name, note, number].filter(Boolean).join(', ')">
    <FplClub :club="p.club" /><span><b>{{ p.name }}</b> <small>{{ note }}</small></span>
    <span v-if="number !== undefined" class="pts">{{ number }}</span><Icon v-else name="next" />
  </button>
</template>
