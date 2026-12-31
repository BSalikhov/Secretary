<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { spanOf, whenChoices } from '../lib/dates'
import { t } from '../lib/i18n'
import { addItem, possibleParents, type Area } from '../lib/items'
import { all, now, route } from './state'
import AreaSelect from './AreaSelect.vue'
import Sheet from './Sheet.vue'

const emit = defineEmits<{ close: [] }>()
const choices = computed(() => whenChoices(now.value))
const [page, h, period] = route.value
const onScreen = choices.value.find(c => page === 'plan' && c.h === h && (period ? c.period === period : true))
const chosen = ref((onScreen ?? choices.value[0]!).id)
const choice = computed(() => choices.value.find(c => c.id === chosen.value) ?? choices.value[0]!)
const title = ref('')
const note = ref('')
const area = ref<Area>()
const parentId = ref('')
const added = ref('')

const parents = computed(() => possibleParents(all.value, choice.value.h))
watch(parents, (list) => { if (!list.some(p => p.id === parentId.value)) parentId.value = '' })

function submit() {
  if (!title.value.trim()) return
  const { h: horizon, period: to } = choice.value
  addItem({ title: title.value.trim(), horizon, period: to, note: note.value.trim() || undefined, area: area.value, parentId: parentId.value || undefined })
  added.value = t.value.addedTo(spanOf(horizon, to, now.value))
  title.value = ''
  note.value = ''
}
</script>

<template>
  <Sheet :title="t.newPlan" @close="emit('close')">
    <form @submit.prevent="submit">
      <input v-model="title" class="big" autofocus :aria-label="t.whatToDo" :placeholder="t.whatToDo" enterkeyhint="done">
      <textarea v-model="note" class="describe" rows="2" :aria-label="t.descriptionOptional" :placeholder="t.descriptionOptional" />
      <fieldset class="chips">
        <legend>{{ t.when }}</legend>
        <label v-for="c in choices" :key="c.id"><input v-model="chosen" type="radio" name="when" :value="c.id"><span>{{ c.name }}</span></label>
      </fieldset>
      <div class="fields">
        <label v-if="parents.length" class="half">{{ t.servesGoal }}
          <select v-model="parentId">
            <option value="">{{ t.none }}</option>
            <option v-for="p in parents" :key="p.id" :value="p.id">{{ p.title }} ({{ t.within(spanOf(p.horizon, p.period, now)) }})</option>
          </select>
        </label>
        <label class="half">{{ t.area }}<AreaSelect v-model="area" /></label>
      </div>
      <div class="submit">
        <span role="status">{{ added }}</span>
        <button :disabled="!title.trim()">{{ t.add }}</button>
      </div>
    </form>
  </Sheet>
</template>
