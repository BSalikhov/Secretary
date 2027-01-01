<script setup lang="ts">
// How many prayers were skipped between two dates. Opened with a period, it changes that one.
import { computed, reactive, ref } from 'vue'
import { checkDates, keyOf } from '../lib/dates'
import { t } from '../lib/i18n'
import { countPeriod, earlier, removePeriod, savePeriod, suggestEnd, type Period } from '../lib/makeup'
import { PRAYERS } from '../lib/prayer'
import DateRange from './DateRange.vue'
import Sheet from './Sheet.vue'
import { now, showToast } from './state'

const { period } = defineProps<{ period?: Period }>()
const emit = defineEmits<{ close: [] }>()
const today = computed(() => keyOf('day', now.value))
const draft = reactive<Period>({
  id: period?.id, from: period?.from ?? '', to: period?.to ?? suggestEnd(today.value),
  prayers: [...period?.prayers ?? PRAYERS], share: period?.share ?? 100, leaveOut: period?.leaveOut ?? 0,
})
const result = computed(() => checkDates(draft.from, draft.to, today.value) ? undefined : countPeriod(draft))
const typed = computed(() => draft.prayers.reduce((n, p) => n + earlier(p), 0))
const replace = ref(false)
const SHARES = [100, 75, 50, 25]

const leaveOut = (e: Event) => { draft.leaveOut = Math.max(0, Math.trunc(Number((e.target as HTMLInputElement).value)) || 0) }
function finish(text: string, undo: () => void) {
  emit('close')
  showToast(text, undo)
}
</script>

<template>
  <Sheet :title="period ? t.prayer.calc.change : t.calc.title" :close-label="t.cancel" @close="emit('close')">
    <form class="calculator" @submit.prevent="finish(period ? t.calc.saved : t.calc.added, savePeriod(draft, replace))">
      <DateRange v-model:from="draft.from" v-model:to="draft.to" />
      <template v-if="result">
        <div class="result" role="status">
          <b>{{ t.prayer.calc.total(result.total) }}</b>
          <span>{{ t.prayer.calc.days(result.days) }}</span>
          <small v-if="result.already">{{ t.prayer.calc.already(result.already) }}</small>
        </div>
        <fieldset class="five">
          <legend>{{ t.prayer.calc.which }}</legend>
          <label v-for="p in PRAYERS" :key="p">
            <input v-model="draft.prayers" type="checkbox" :value="p">
            <span>{{ t.prayer.names[p] }} <b>{{ t.number(result.counts[p]) }}</b></span>
          </label>
        </fieldset>
        <fieldset class="rate four">
          <legend>{{ t.prayer.calc.share }}</legend>
          <div>
            <label v-for="s in SHARES" :key="s"><input v-model="draft.share" type="radio" name="share" :value="s"><span>{{ t.prayer.calc.shares[s] }}</span></label>
          </div>
        </fieldset>
        <div class="number">
          <label for="leave-out">{{ t.prayer.calc.leaveOut }}</label>
          <input id="leave-out" type="number" inputmode="numeric" min="0" :value="draft.leaveOut || ''" placeholder="0" aria-describedby="leave-out-hint" @input="leaveOut">
          <small id="leave-out-hint">{{ t.prayer.calc.leaveOutHint }}</small>
        </div>
        <label v-if="typed" class="switch"><span>{{ t.prayer.calc.replace(typed) }}</span><input v-model="replace" type="checkbox"></label>
      </template>
      <div class="finish">
        <button :disabled="!result?.total">{{ period ? t.calc.save : t.calc.add }}</button>
        <button v-if="period" type="button" class="danger" @click="finish(t.removed, removePeriod(period.id!))">{{ t.remove }}</button>
      </div>
    </form>
  </Sheet>
</template>
