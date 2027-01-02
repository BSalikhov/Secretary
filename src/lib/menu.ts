import { shallowRef } from 'vue'
import { getState, put } from './store'

const ID = 'menu'
/** Apps in the order chosen by hand. Those it does not know come last, in their own order. */
export function inMenuOrder(ids: string[]): string[] {
  const r = getState().records[ID], order: unknown = r && !r.deleted ? r.order : undefined
  const place = (id: string) => { const n = Array.isArray(order) ? order.indexOf(id) : -1; return n < 0 ? Infinity : n }
  return ids.map((id, n) => ({ id, n, at: place(id) })).sort((a, b) => a.at === b.at ? a.n - b.n : a.at - b.at).map(x => x.id)
}
/** `ids` are in the order on screen. */
export function moveInMenu(ids: string[], from: number, to: number) {
  const order = [...ids]
  order.splice(to, 0, ...order.splice(from, 1))
  put({ id: ID, type: 'menu', order })
}

export const MENU_VIEWS = ['list', 'compact', 'icons'] as const
export type MenuView = typeof MENU_VIEWS[number]
const KEY = 'secretary.menuView', saved = localStorage.getItem(KEY) as MenuView
/** How the menu looks on this device: a phone and a laptop have different room. */
export const menuView = shallowRef<MenuView>(MENU_VIEWS.includes(saved) ? saved : 'list')
export function setMenuView(v: MenuView) {
  menuView.value = v
  try { localStorage.setItem(KEY, v) } catch { /* It lasts until the app is closed. */ }
}
