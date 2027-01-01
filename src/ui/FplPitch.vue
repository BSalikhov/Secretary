<script setup lang="ts">
// Each player is a small dial: the ring fills with the points expected. Each mown stripe holds one line of the team.
import { computed } from 'vue'
import { squad } from '../lib/fpl'
import { t } from '../lib/i18n'
import { dec, matchText, nameOf, player, pointsAt } from './useFpl'
import { levelOf } from './useLevel'

const emit = defineEmits<{ open: [id: number] }>()
const RING = 2 * Math.PI * 19
/** A full ring. */
const FULL = 8
const man = (id: number) => {
  const x = pointsAt(id), p = player(id), s = squad.value!
  return { id, name: nameOf(id), x: dec(x), arc: Math.min(1, Math.max(.02, x / FULL)) * RING, level: levelOf(id), match: p ? matchText(p.club) : '', mark: id === s.captain ? 'captain' : levelOf(id) === 'bad' ? 'warn' : id === s.vice ? 'vice' : '' }
}
const lines = computed(() => { const e = squad.value!.order.slice(0, 11); return [1, 2, 3, 4].map(pos => e.filter(id => (player(id)?.pos ?? 4) === pos).map(man)) })
const bench = computed(() => squad.value!.order.slice(11).map(man))
</script>

<template>
  <div>
    <div class="pitch">
      <svg viewBox="0 0 340 330" preserveAspectRatio="none" aria-hidden="true"><path class="chalk" d="M80 0v42h180V0M128 0v14h84V0" /></svg>
      <div class="line-up">
        <div v-for="(line, n) in [...lines, bench]" :key="n" class="line" :class="{ bench: n === 4 }">
          <p v-if="n === 4">{{ t.fantasy.bench }}</p>
          <button v-for="m in line" :key="m.id" class="man" :aria-label="t.fantasy.man(m.name, m.x, m.match)" @click="emit('open', m.id)">
            <svg viewBox="-22 -22 44 44" :class="m.level" aria-hidden="true">
              <circle class="face" r="17" /><circle class="track" r="19" /><circle class="arc" r="19" :stroke-dasharray="`${m.arc} 999`" transform="rotate(-90)" /><text y="5">{{ m.x }}</text>
            </svg>
            <i v-if="m.mark" :class="m.mark">{{ m.mark === 'captain' ? t.fantasy.captainMark : m.mark === 'vice' ? t.fantasy.viceMark : '!' }}</i>
            <b>{{ m.name }}</b><span>{{ m.match }}</span>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
