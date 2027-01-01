<script setup lang="ts">
import { clubColours } from '../lib/clubs'
import { clubCode } from './useFpl'

defineProps<{ club: number }>()
</script>

<template>
  <span class="club" :style="clubColours(clubCode(club))">{{ clubCode(club) }}</span>
</template>
