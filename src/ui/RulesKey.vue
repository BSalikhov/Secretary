<script setup lang="ts">
import { t } from '../lib/i18n'
import { RULES } from '../lib/quranTexts'
</script>

<template><ul class="rules"><li v-for="r in RULES" :key="r"><i :class="`rule ${r}`" />{{ t.quran.colours.rules[r] }}</li></ul></template>
