<script setup lang="ts">
defineProps<{ of: number }>()
</script>

<template>
  <span class="sure" aria-hidden="true"><u v-for="n in 10" :key="n" :class="{ on: n <= of }" /></span>
</template>
