<script setup lang="ts">
import { t } from '../lib/i18n'
import { place } from '../lib/quran'
import { goOnLink } from './useQuran'

const go = () => { location.hash = goOnLink() }
</script>

<template><button v-if="place()" class="stop" @click="go">{{ t.quran.goOn }}</button></template>
