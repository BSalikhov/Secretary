// @vitest-environment happy-dom
import { render } from '@testing-library/vue'
import { nextTick } from 'vue'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { addItem } from '../src/lib/items'
import { setLanguage } from '../src/lib/i18n'
import { saveReview } from '../src/lib/review'
import { getState } from '../src/lib/store'
import App from '../src/ui/App.vue'
import { startApp } from '../src/ui/state'
import { click, pick, reset, screen } from './ui'

startApp()
beforeEach(() => reset())
afterEach(() => setLanguage('en'))
const go = async (hash: string) => {
  location.hash = hash
  dispatchEvent(new Event('hashchange'))
  await nextTick()
}

test('choosing a language changes the app at once, and back', async () => {
  render(App)
  await go('#/settings')
  await pick('Language', 'Русский')
  screen.getByRole('heading', { name: 'Настройки' })
  expect(document.documentElement.lang).toBe('ru')
  await go('#/today')
  screen.getByRole('heading', { name: 'Четверг, 31 декабря' })
  screen.getByLabelText('Добавить задачу на эту неделю')
  await go('#/settings')
  await pick('Язык', 'Özbekça')
  screen.getByRole('heading', { name: 'Sozlamalar' })
  expect(document.documentElement.lang).toBe('uz')
  await pick('Til', 'Qurilmadagidek')
  screen.getByRole('heading', { name: 'Settings' })
})
test('an open error is translated too', async () => {
  render(App)
  await go('#/settings')
  const file = new File(['{}'], 'x.json')
  const input = document.querySelector<HTMLInputElement>('input[type=file]')!
  Object.defineProperty(input, 'files', { value: [file] })
  input.dispatchEvent(new Event('change'))
  await screen.findByText(/not a Secretary backup/)
  await pick('Language', 'Русский')
  screen.getByText(/не является копией Secretary/)
})
test('moving a task says it in one whole phrase, and saves the same record', async () => {
  const id = addItem({ title: 'Call mum', horizon: 'day', period: '2026-12-31' })
  setLanguage('ru')
  render(App)
  await go('#/today')
  await click('Изменить: Call mum')
  await click('Перенести на завтра')
  await screen.findByText('Перенесено на завтра')
  expect(getState().records[id]).toMatchObject({ title: 'Call mum', period: '2027-01-01', horizon: 'day' })
})
test('no English is left on any screen', async () => {
  addItem({ title: '1', horizon: 'day', period: '2026-12-31', area: 'work', percent: 30 })
  const goal = addItem({ title: '2', horizon: 'year', period: '2027', area: 'faith' })
  addItem({ title: '3', horizon: 'month', period: '2027-01', parentId: goal })
  addItem({ title: '4', horizon: 'year', period: '2026', state: 'done' })
  addItem({ title: '5', horizon: 'year', period: '2026' })
  addItem({ title: '6', horizon: 'year', period: '2026', state: 'dropped' })
  addItem({ title: '7', horizon: 'later', period: 'later', by: '2030' })
  addItem({ title: '8', horizon: 'day', period: '2026-12-20' })
  saveReview(2026, { ratings: { faith: 1, work: 4 }, answers: { proud: '9' } })
  setLanguage('ru')
  const { container } = render(App)
  const left: string[] = []
  const check = (where: string) => {
    const words = [...container.querySelectorAll('*')].flatMap(e => [
      ...[...e.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent!),
      ...['aria-label', 'placeholder', 'title', 'aria-valuetext', 'label'].map(a => e.getAttribute(a) ?? ''),
    ])
    for (const w of words) if (/[a-z]/i.test(w.replace(/Secretary|English|Özbekça/g, ''))) left.push(`${where}: ${w}`)
  }
  for (const h of ['', 'settings', 'today', 'plan/day', 'plan/week', 'plan/month/2027-01', 'plan/year/2027', 'plan/later',
    'review/2026/1', 'review/2026/2', 'review/2026/3', 'review/2026/4', 'review/2026/5']) {
    await go(`#/${h}`)
    check(h)
  }
  for (const [page, title] of [['today', '1'], ['today', '8'], ['plan/month/2027-01', '3'], ['plan/year/2026', '6'], ['plan/later', '7']]) {
    await go(`#/${page}`)
    await click(new RegExp(`^Изменить: ${title}`))
    check(`edit ${title}`)
    await click('Закрыть')
  }
  await click('Новое')
  check('quick add')
  expect(left).toEqual([])
})
