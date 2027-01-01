import type { Component } from 'vue'
import FastingApp from './FastingApp.vue'
import FastingTile from './FastingTile.vue'
import PlannerApp from './PlannerApp.vue'
import PlannerTile from './PlannerTile.vue'
import PrayerApp from './PrayerApp.vue'
import PrayerTile from './PrayerTile.vue'

export interface MiniApp {
  /** Where its tile leads. */
  href: string
  /** First parts of the addresses it owns: "today" is #/today. */
  pages: string[]
  app: Component
  /** What the menu shows about it. */
  tile: Component
}

/** Every app in the menu, in order. Add an app by adding it here. */
export const apps: MiniApp[] = [
  { href: '#/today', pages: ['today', 'plan', 'review'], app: PlannerApp, tile: PlannerTile },
  { href: '#/prayer', pages: ['prayer'], app: PrayerApp, tile: PrayerTile },
  { href: '#/fasting', pages: ['fasting'], app: FastingApp, tile: FastingTile },
]
