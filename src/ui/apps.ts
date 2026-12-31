import type { Component } from 'vue'
import PlannerApp from './PlannerApp.vue'
import PlannerTile from './PlannerTile.vue'

export interface MiniApp {
  name: string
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
  { name: 'Planner', href: '#/today', pages: ['today', 'plan', 'review'], app: PlannerApp, tile: PlannerTile },
]
