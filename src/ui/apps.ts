import { computed, type Component } from 'vue'
import { t } from '../lib/i18n'
import { account } from '../lib/sync'
import BooksApp from './BooksApp.vue'
import BookTile from './BookTile.vue'
import BookTileAction from './BookTileAction.vue'
import FastingApp from './FastingApp.vue'
import FastingTile from './FastingTile.vue'
import FplApp from './FplApp.vue'
import FplTile from './FplTile.vue'
import PlannerApp from './PlannerApp.vue'
import PlannerTile from './PlannerTile.vue'
import PrayerApp from './PrayerApp.vue'
import PrayerTile from './PrayerTile.vue'
import QuranApp from './QuranApp.vue'
import QuranTile from './QuranTile.vue'
import QuranTileAction from './QuranTileAction.vue'

export interface MiniApp {
  /** Where its tile leads. */
  href: string
  title: () => string
  /** First parts of the addresses it owns: "today" is #/today. The first one is its name in the saved order. */
  pages: string[]
  app: Component
  /** What the menu shows about it. */
  tile: Component
  /** A button on the tile. The tile is a link, so it can't hold one. */
  action?: Component
  /** Only the owner sees it. */
  ownerOnly?: boolean
}

/** Every app, in order. Add an app by adding it here. */
const all: MiniApp[] = [
  { href: '#/today', title: () => t.value.planner, pages: ['today', 'plan', 'review'], app: PlannerApp, tile: PlannerTile },
  { href: '#/prayer', title: () => t.value.prayer.title, pages: ['prayer'], app: PrayerApp, tile: PrayerTile },
  { href: '#/fasting', title: () => t.value.fasting.title, pages: ['fasting'], app: FastingApp, tile: FastingTile },
  { href: '#/books', title: () => t.value.books.title, pages: ['books'], app: BooksApp, tile: BookTile, action: BookTileAction },
  { href: '#/fantasy', title: () => t.value.fantasy.title, pages: ['fantasy'], app: FplApp, tile: FplTile, ownerOnly: true },
  { href: '#/quran', title: () => t.value.quran.title, pages: ['quran'], app: QuranApp, tile: QuranTile, action: QuranTileAction },
]
/** Those the person signed in can use. */
export const apps = computed(() => all.filter(a => !a.ownerOnly || account.value?.role === 'owner'))
