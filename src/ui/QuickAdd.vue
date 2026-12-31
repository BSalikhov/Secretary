<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { inSentence, keyOf, shift, type Horizon } from '../lib/dates'
import { addItem, possibleParents, type Area } from '../lib/items'
import { all, now, route } from './state'
import AreaSelect from './AreaSelect.vue'
import Sheet from './Sheet.vue'

const emit = defineEmits<{ close: [] }>()
const choices = computed(() => {
  const at = (h: Horizon, n: number, name?: string) => {
    const period = shift(h, keyOf(h, now.value), n)
    return { h, period, id: `${h}/${period}`, name: name ?? period }
  }
  return [
    at('day', 0, 'Today'), at('day', 1, 'Tomorrow'), at('week', 0, 'This week'), at('week', 1, 'Next week'),
    at('month', 0, 'This month'), at('month', 1, 'Next month'), at('year', 0), at('year', 1), at('later', 0, '5 to 10 years'),
  ]
})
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
  added.value = `Added to ${horizon === 'later' ? 'the next 5 to 10 years' : inSentence(horizon, to, now.value)}`
  title.value = ''
  note.value = ''
}
</script>

<template>
  <Sheet title="New plan" @close="emit('close')">
    <form @submit.prevent="submit">
      <input v-model="title" class="big" autofocus aria-label="What do you want to do?" placeholder="What do you want to do?" enterkeyhint="done">
      <textarea v-model="note" class="describe" rows="2" aria-label="Description (optional)" placeholder="Description (optional)" />
      <fieldset class="chips">
        <legend>When</legend>
        <label v-for="c in choices" :key="c.id"><input v-model="chosen" type="radio" name="when" :value="c.id"><span>{{ c.name }}</span></label>
      </fieldset>
      <div class="fields">
        <label v-if="parents.length">Serves the goal
          <select v-model="parentId">
            <option value="">None</option>
            <option v-for="p in parents" :key="p.id" :value="p.id">{{ p.title }} ({{ inSentence(p.horizon, p.period, now) }})</option>
          </select>
        </label>
        <label>Area of life<AreaSelect v-model="area" /></label>
      </div>
      <div class="submit">
        <span role="status">{{ added }}</span>
        <button :disabled="!title.trim()">Add</button>
      </div>
    </form>
  </Sheet>
</template>
