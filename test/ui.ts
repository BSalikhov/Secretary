import userEvent from '@testing-library/user-event'
import { screen } from '@testing-library/vue'
import { all, now, quickAddOpen, route, toast } from '../src/ui/state'
import { restore } from '../src/lib/store'

export const NYE = new Date(2026, 11, 31, 12)
export const reset = (d = NYE) => { quickAddOpen.value = false; route.value = []; restore([]); now.value = d; toast.value = undefined; location.hash = '' }
export const byTitle = (t: string) => all.value.find(i => i.title === t)!
export const click = async (name: string | RegExp, role = 'button') => userEvent.click(await screen.findByRole(role, { name }))
export const type = async (label: string, text: string) => {
  const el = await screen.findByLabelText(label)
  await userEvent.clear(el)
  await userEvent.type(el, text)
}
export const pick = (label: string, option: string) => userEvent.selectOptions(screen.getByLabelText(label), option)
export { screen }
/** The browser's store for answers, which the test browser lacks. */
export function fakeCaches() {
  const all = new Map<string, Map<string, string>>()
  return {
    open: async (name: string) => {
      if (!all.has(name)) all.set(name, new Map())
      const m = all.get(name)!
      return { match: async (k: string) => m.has(k) ? new Response(m.get(k)) : undefined, put: async (k: string, r: Response) => void m.set(k, await r.text()) }
    },
    delete: async (name: string) => all.delete(name),
    size: () => all.size,
  }
}
