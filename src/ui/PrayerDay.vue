<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { keyOf, label, rangeOf, shift } from '../lib/dates'
import { t } from '../lib/i18n'
import { currentPrayer, markOf, PRAYERS, prayerSettings, prayerTimes, setMark, statusOf, timeText } from '../lib/prayer'
import { checkReminders, reminderState } from '../lib/reminders'
import { records, undoPoint } from '../lib/store'
import BackLink from './BackLink.vue'
import DayRing from './DayRing.vue'
import Icon from './Icon.vue'
import PlaceField from './PlaceField.vue'
import PrayerDial from './PrayerDial.vue'
import PrayerRow from './PrayerRow.vue'
import { now, showToast } from './state'

const { day } = defineProps<{ day: string }>()
const today = computed(() => keyOf('day', now.value))
const yesterday = computed(() => shift('day', today.value, -1))
const isToday = computed(() => day === today.value)
const times = computed(() => prayerTimes(day))
const hasPlace = computed(() => !!prayerSettings().place)

/** Offered until it is taken or turned down. */
const HINT = 'secretary.remindersHint'
const turnedDown = ref(!!localStorage.getItem(HINT))
const suggest = computed(() => isToday.value && !!times.value && !turnedDown.value && ['off', 'install', 'needsSync'].includes(reminderState.value))
function dismiss() {
  turnedDown.value = true
  localStorage.setItem(HINT, 'no')
}
onMounted(() => void checkReminders())

const open = (d: string) => PRAYERS.filter(p => !markOf(d, p) && statusOf(d, p, now.value) === 'past')
/** Isha lasts until Fajr, so after midnight yesterday's can still be prayed. */
const lateIsha = computed(() => {
  const c = currentPrayer(now.value)
  return isToday.value && c?.day === yesterday.value && !markOf(c.day, c.prayer) ? c : undefined
})
const used = computed(() => Object.values(records.value).some(r => r.type === 'prayer' && !r.deleted && (r.day as string) < today.value))
const forgotten = computed(() => isToday.value && used.value ? open(yesterday.value).length : 0)
const rest = computed(() => open(day))

const week = computed(() => {
  const monday = keyOf('day', rangeOf('week', keyOf('week', rangeOf('day', day)[0]))[0])
  return Array.from({ length: 7 }, (_, i) => {
    const key = shift('day', monday, i)
    return { key, letter: t.value.weekdays[i], number: Number(key.slice(8)), future: key > today.value, name: label('day', key) }
  })
})
function fillRest() {
  const undo = undoPoint(rest.value.map(p => `prayer:${day}:${p}`))
  rest.value.forEach(p => setMark(day, p, 'ontime'))
  showToast(t.value.prayer.restMarked, undo)
}
</script>

<template>
  <main class="today">
    <header class="sky">
      <div class="title">
        <BackLink />
        <h1>{{ label('day', day) }}</h1>
        <a href="#/prayer/reminders" class="bell" :class="{ on: reminderState === 'on' }" :aria-label="t.prayer.remind.title"><Icon name="bell" /></a>
      </div>
      <PrayerDial :day="day" />
      <nav class="week rings" :aria-label="t.daysOfWeek">
        <component :is="d.future ? 'span' : 'a'" v-for="d in week" :key="d.key" class="day" :href="d.future ? undefined : d.key === today ? '#/prayer' : `#/prayer/${d.key}`"
          :aria-label="d.future ? undefined : d.name" :aria-current="d.key === day ? 'date' : undefined">
          <span>{{ d.letter }}</span><i><DayRing :day="d.key" /><b>{{ d.number }}</b></i>
        </component>
      </nav>
    </header>
    <div class="lists">
      <section v-if="!hasPlace" class="where">
        <h2>{{ t.prayer.whereTitle }}</h2>
        <p class="lead">{{ t.prayer.whereLead }}</p>
        <PlaceField />
      </section>
      <p v-else-if="!times" class="error" role="alert">{{ t.prayer.noTimes }}</p>
      <div v-if="suggest" class="suggest">
        <a class="button" href="#/prayer/reminders">{{ t.prayer.remind.turnOn }}</a>
        <button class="plain-button" @click="dismiss">{{ t.prayer.remind.notNow }}</button>
      </div>
      <a v-if="forgotten" class="forgotten" :href="`#/prayer/${yesterday}`">{{ t.prayer.yesterdayOpen(forgotten) }}</a>
      <ul class="prayers">
        <PrayerRow v-if="lateIsha" :key="lateIsha.day" :day="lateIsha.day" :prayer="lateIsha.prayer" yesterday />
        <template v-for="p in PRAYERS" :key="day + p">
          <PrayerRow :day="day" :prayer="p" />
          <li v-if="p === 'fajr' && times" class="sunrise">
            <Icon name="today" /><span>{{ t.prayer.sunriseEnds }}</span>{{ ' ' }}<time>{{ timeText(times.sunrise) }}</time>
          </li>
        </template>
      </ul>
      <button v-if="!isToday && rest.length > 1" class="quiet" @click="fillRest">{{ t.prayer.restOnTime }}</button>
    </div>
  </main>
</template>
