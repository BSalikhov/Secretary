<script setup lang="ts">
// The sign that ends a verse: a gold medallion with the verse's number, as in printed mushafs.
import { arabicNumber } from './useQuran'

defineProps<{ n: number }>()
</script>

<template><svg viewBox="0 0 40 44" aria-hidden="true"><path class="gold" d="M20 0c1.500 3.500 4 4.500 7.500 5.500A18 18 0 0 1 27.500 38.500C24 39.500 21.500 40.500 20 44c-1.500-3.500-4-4.500-7.500-5.500A18 18 0 0 1 12.500 5.500C16 4.500 18.500 3.500 20 0z" /><circle class="line" cx="20" cy="22" r="15.300" /><circle class="field" cx="20" cy="22" r="12.700" /></svg><b :class="{ long: n > 99 }">{{ arabicNumber(n) }}</b></template>
