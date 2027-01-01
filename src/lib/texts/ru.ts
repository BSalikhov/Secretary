import type { Span } from '../dates'
import type { Texts } from './en'

const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('ru', o)
const upper = (s: string) => s.replace(/^./, c => c.toUpperCase())
const rules = new Intl.PluralRules('ru')
/** 1 запись, 2 записи, 5 записей. */
const plural = (n: number, one: string, few: string, many: string) => ({ one, few }[rules.select(n) as string] ?? many)

// Monday first, as in "on Friday" and "since Friday".
const ON = ['понедельник', 'вторник', 'среду', 'четверг', 'пятницу', 'субботу', 'воскресенье']
const SINCE = ['с понедельника', 'со вторника', 'со среды', 'с четверга', 'с пятницы', 'с субботы', 'с воскресенья']
const weekday = (d: Date) => (d.getDay() + 6) % 7

/** "31 декабря": the month after a day is in the genitive. */
const dayMonth = (d: Date) => fmt(d, { day: 'numeric', month: 'long' })
const monthOf = (d: Date) => dayMonth(d).replace(/^\d+ /, '')
const month = (d: Date) => `${fmt(d, { month: 'long' })} ${d.getFullYear()}`
const week = (p: Span) => p.start.getMonth() === p.last.getMonth()
  ? `${p.start.getDate()}–${dayMonth(p.last)}` : `${dayMonth(p.start)} – ${dayMonth(p.last)}`

function label(p: Span): string {
  if (p.h === 'later') return 'Ближайшие 5–10 лет'
  if (p.h === 'year') return p.key
  if (p.h === 'day') return upper(`${fmt(p.start, { weekday: 'long' })}, ${dayMonth(p.start)}`)
  return p.h === 'month' ? upper(month(p.start)) : week(p)
}
const NEAR = {
  day: ['вчера', 'сегодня', 'завтра'],
  week: ['прошлая неделя', 'эта неделя', 'следующая неделя'],
  month: ['прошлый месяц', 'этот месяц', 'следующий месяц'],
  year: ['прошлый год', 'этот год', 'следующий год'],
}
function within(p: Span): string {
  if (p.h === 'later') return 'потом'
  if (p.near !== undefined) return NEAR[p.h][p.near + 1]!
  return p.h === 'week' ? label(p) : label(p).toLowerCase()
}
const name = (p: Span) => upper(within(p))
/** "на завтра", "на пятницу, 15 января". */
function on(p: Span): string {
  if (p.h === 'week') return `на ${p.near === undefined ? `неделю ${week(p)}` : ['прошлую', 'эту', 'следующую'][p.near + 1] + ' неделю'}`
  if (p.near !== undefined || p.h === 'later' || p.h === 'month') return `на ${within(p)}`
  return p.h === 'year' ? `на ${p.key} год` : `на ${ON[weekday(p.start)]}, ${dayMonth(p.start)}`
}
/** "со вчерашнего дня", "с сентября 2026". */
function since(p: Span): string {
  if (p.h === 'later') return 'из прежних планов'
  if (p.near !== undefined) return `с${p.h === 'day' && p.near < 0 ? 'о' : ''} ${{
    day: ['вчерашнего дня', 'сегодняшнего дня', 'завтрашнего дня'],
    week: ['прошлой недели', 'этой недели', 'следующей недели'],
    month: ['прошлого месяца', 'этого месяца', 'следующего месяца'],
    year: ['прошлого года', 'этого года', 'следующего года'],
  }[p.h][p.near + 1]}`
  if (p.h === 'day') return `${SINCE[weekday(p.start)]}, ${dayMonth(p.start)}`
  if (p.h === 'week') return `с недели ${week(p)}`
  return p.h === 'month' ? `с ${monthOf(p.start)} ${p.start.getFullYear()}` : `с ${p.key} года`
}

export const ru: Texts = {
  label, name, within,
  moved: p => `Перенесено ${on(p)}`,
  move: p => `Перенести ${on(p)}`,
  from: p => upper(since(p)),
  addedTo: p => p.h === 'later' ? 'Добавлено в планы на 5–10 лет' : `Добавлено ${on(p)}`,
  addFor: (p, goal) => `Добавить ${goal ? 'цель' : 'задачу'}${p.h === 'later' ? '' : ` ${on(p)}`}`,
  years5to10: '5–10 лет',
  weekdays: ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'],
  monthShort: d => fmt(d, { month: 'short' }).replace('.', ''),
  stamp: d => `${dayMonth(d)}, ${d.toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })}`,
  number: n => n.toLocaleString('ru'),
  dayMonth,
  range: (a, b) => `${dayMonth(a)}${a.getFullYear() === b.getFullYear() ? '' : ` ${a.getFullYear()}`} – ${dayMonth(b)} ${b.getFullYear()}`,

  areas: { faith: 'Вера', health: 'Здоровье', family: 'Семья', learning: 'Учёба', work: 'Работа', money: 'Деньги', business: 'Бизнес' },
  scores: ['Забыто', 'Слабо', 'Средне', 'Хорошо', 'Отлично'],
  questions: {
    proud: 'За что вы больше всего благодарны и чем гордитесь?',
    hard: 'Что было трудно и как вы с этим справились?',
    learned: 'Что вы узнали о себе?',
    people: 'Кто вам помог и кому нужно больше вашего времени?',
    leave: 'Какая привычка или тревога останется в прошлом?',
  },

  add: 'Добавить', back: 'Назад', next: 'Далее', close: 'Закрыть', cancel: 'Отмена', undo: 'Отменить', home: 'Главная', backToMenu: 'Назад в меню',
  when: 'Когда', none: 'Нет', today: 'Сегодня', settings: 'Настройки', syncProblem: 'Проблема с синхронизацией',
  servesGoal: 'Ради какой цели', area: 'Сфера жизни', noArea: 'Без сферы', newGoalArea: 'Сфера для новой цели',
  storageFull: 'На устройстве закончилось место, поэтому новые изменения не сохраняются. Сохраните копию в настройках, затем освободите место.',

  planner: 'Планы', plan: 'План', review: 'Итоги', goals: 'Цели', newButton: 'Новое',
  nothingToday: 'На сегодня планов нет', allDoneToday: 'На сегодня всё готово',
  openToday: (open, percent) => `На сегодня ${plural(open, 'осталась', 'осталось', 'осталось')} ${open} ${plural(open, 'задача', 'задачи', 'задач')}, готово ${percent}%`,
  openCount: n => `${plural(n, 'осталась', 'осталось', 'осталось')} ${n} ${plural(n, 'задача', 'задачи', 'задач')}`,
  plansByPeriod: 'Планы по периодам', daysOfWeek: 'Дни недели',
  gonePercent: n => `Прошло ${n}%`, donePercent: n => `Готово ${n}%`, noPlans: 'Нет планов',
  continueReview: year => `Продолжить итоги ${year} года`,
  startReview: year => `Завершите ${year}, начните ${year + 1}`,
  reviewInvite: 'Оглянитесь на прошедший год, затем поставьте цели на следующий.',
  periodLength: 'Длина периода',
  tabs: { day: 'День', week: 'Неделя', month: 'Месяц', year: 'Год', later: '5–10 лет' },
  previousPeriod: { day: 'Предыдущий день', week: 'Предыдущая неделя', month: 'Предыдущий месяц', year: 'Предыдущий год', later: 'Назад' },
  nextPeriod: { day: 'Следующий день', week: 'Следующая неделя', month: 'Следующий месяц', year: 'Следующий год', later: 'Далее' },
  now: 'Сейчас', laterLead: 'Какой вы хотите видеть свою жизнь. Цели на год могут вести к этому.',
  notes: 'Заметки', notesHint: 'Что получилось, что изменить', laterNotesHint: 'Почему это для вас важно',

  editItem: title => `Изменить: ${title}`,
  reorder: (title, n, total) => `Изменить порядок: ${title}, ${n} из ${total}`,
  forGoal: title => `Для цели: ${title}`,
  byYear: year => `К ${year} году`,
  stepsDone: (done, total) => `${done} из ${total} ${plural(total, 'шага', 'шагов', 'шагов')}`,
  done: 'Готово', notDone: 'Не готово', letGo: 'Отпущено', carriedForward: 'Перенесено дальше',
  editTask: 'Изменить задачу', editGoal: 'Изменить цель', name_: 'Название', description: 'Описание', date: 'Дата', reachBy: 'Достичь к (год)',
  carryTo: year => `Перенести на ${year} год`, carriedTo: year => `Перенесено на ${year} год`,
  doToday: 'Сделать сегодня', letItGo: 'Отпустить', makeActive: 'Вернуть в планы', activeAgain: 'Возвращено в планы',
  delete: 'Удалить', deleted: 'Удалено',
  howMuchDone: 'Сколько сделано',
  countedFromSteps: (done, total) => `Считается по шагам: готово ${done} из ${total}`,
  newPlan: 'Новый план', whatToDo: 'Что вы хотите сделать?', descriptionOptional: 'Описание (необязательно)',

  inReview: year => `Итоги ${year} года`,
  reviewSteps: year => ['Что произошло', 'Сферы жизни', 'Вопросы', `План на ${year + 1}`, 'Сводка'],
  stepOf: (n, total, step) => `Шаг ${n} из ${total}: ${step}`,
  nextStep: step => `Далее: ${step}`,
  rateLead: year => `Как прошёл ${year} год в каждой сфере?`,
  questionsLead: 'Можно отвечать коротко. Всё сохраняется, пока вы пишете.',
  whatYouDid: year => `Что вы сделали в ${year} году`,
  whatYouDidLead: 'Большое и малое. Вспомнить помогут фотографии, календарь и история платежей.',
  somethingDone: 'Что-то сделанное', remove: 'Убрать', removed: 'Убрано', removeItem: title => `Убрать: ${title}`,
  unfinished: 'Что вы хотели сделать, но не закончили',
  unfinishedLead: year => `Добавьте каждое дело и решите: важно ли оно ещё в ${year} году?`,
  somethingUnfinished: 'Что-то незаконченное',
  carryItem: (title, year) => `Перенести на ${year} год: ${title}`,
  letItemGo: title => `Отпустить: ${title}`,
  itemIsDone: title => `Уже сделано: ${title}`,
  iDidIt: 'Уже сделано', markedDone: 'Отмечено как сделанное',
  intention: year => `Ваше намерение на ${year} год`,
  intentionHint: 'Одно предложение. Весь год оно будет вверху страницы «Сегодня».',
  goalsFor: year => `Цели на ${year} год`,
  lowScores: areas => `Низкие оценки: ${new Intl.ListFormat('ru').format(areas).toLowerCase()}.`,
  goalsLead: 'Несколько целей, которых вы достигнете, лучше длинного списка.',
  firstSteps: 'Первые шаги в январе',
  firstStepsLead: 'Что продвинет каждую цель в этом месяце? Шаги появятся в плане на январь.',
  firstStepFor: title => `Первый шаг к цели: ${title}`,
  doneIn: year => `Сделано в ${year} году`, areasTitle: 'Сферы жизни',
  intentionFor: year => `Намерение на ${year} год`,
  summaryEmpty: ['Здесь пока ничего нет. Начните с шага', '«Что произошло»', '.'],
  summaryText: 'Текст сводки для копирования', copySummary: 'Скопировать сводку', summaryCopied: 'Сводка скопирована',
  openYear: year => `Открыть ${year} год`,
  finishReview: year => `Завершить итоги ${year} года`, reviewFinished: year => `Итоги ${year} года завершены`,

  language: 'Язык', sameAsDevice: 'Как на устройстве',
  sync: 'Синхронизация', syncing: 'Синхронизация…', waitingSync: 'Ждём первой синхронизации.',
  upToDate: when => `Всё синхронизировано. Последний раз: ${when}.`,
  noServer: 'У этой копии приложения нет сервера, поэтому планы остаются на этом устройстве. Чтобы перенести их на другое, сохраните копию.',
  syncNow: 'Синхронизировать', disconnect: 'Отключить это устройство',
  connectLead: 'Ваши планы есть только на этом устройстве. Чтобы видеть их на других, введите ключ синхронизации, который вы задали на сервере.',
  syncKey: 'Ключ синхронизации', connect: 'Подключить',
  backupFile: 'Файл с копией', lastSaved: when => `Последняя копия: ${when}.`, neverSaved: 'На этом устройстве вы ещё не сохраняли копию.',
  keepCopy: 'Храните копию не только на этом устройстве.',
  saveBackup: 'Сохранить копию', restoreFile: 'Восстановить из файла', backupRestored: 'Копия восстановлена',
  serverBackups: 'Копии на сервере',
  serverBackupsLead: 'Сервер хранит копию на начало каждого дня, когда вы пользуетесь приложением, за последние 30 таких дней.',
  showServerBackups: 'Показать копии на сервере', noServerBackups: 'Пока нет. Первая появится при следующей синхронизации.',
  records: n => `${n} ${plural(n, 'запись', 'записи', 'записей')}`,
  restore: 'Восстановить', restoreFrom: from => `Восстановить: ${from}`,
  replaceTitle: 'Заменить всё, что здесь есть?', replaceButton: 'Заменить всё',
  size: n => `Планов и целей в ней: ${n}`,
  replaceText: (from, size) => `Копия (${from}) заменит всё, что сейчас есть в приложении. ${size}. Сразу после этого замену можно отменить.`,

  prayer: {
    title: 'Намаз', history: 'История', makeUp: 'Восполнить', times: 'Время',
    names: { fajr: 'Фаджр', sunrise: 'Восход', dhuhr: 'Зухр', asr: 'Аср', maghrib: 'Магриб', isha: 'Иша' },
    remind: {
      title: 'Напоминания', lead: 'Уведомление, когда наступает время намаза, и ещё одно ближе к концу, если вы его не отметили. В Рамадан — также перед фаджром и на закате.',
      turnOn: 'Включить напоминания', turningOn: 'Включаем…', turnOff: 'Выключить на этом устройстве', on: 'На этом устройстве напоминания включены.',
      test: 'Отправить пробное', testSent: 'Отправлено. Уведомление появится через несколько секунд.', testTitle: 'Напоминания работают', testBody: 'Так вы будете узнавать о каждом намазе.',
      atStart: 'Когда наступает время намаза', before: 'Если не отмечен, до конца его времени', never: 'Никогда', minutes: n => `За ${n} мин`,
      suhoor: 'В Рамадан, перед фаджром', sunset: 'В Рамадан, на закате', fastingNote: 'Для дней, отмеченных как «Пропущен» или «Не считать», напоминаний о посте нет. Если у вас Рамадан начинается в другой день, измените даты в разделе «Пост».',
      suhoorTitle: time => `Сухур до ${time}`, suhoorBody: (n, day, total) => `Осталось ${n} мин. День ${day} из ${total} Рамадана.`,
      sunsetTitle: time => `Время разговения, ${time}`, sunsetBody: (name, until) => `${name} до ${until}.`,
      which: 'Намазы', ishaNote: 'Для иши второе напоминание приходит до середины ночи, а не перед фаджром.',
      needsPlace: 'Сначала укажите, где вы совершаете намаз, чтобы знать время.', choosePlace: 'Выбрать место',
      needsSync: 'Напоминания приходят с вашего сервера. Сначала подключите к нему это устройство в настройках.', openSettings: 'Открыть настройки',
      needsServer: 'У этой копии приложения нет сервера, поэтому она не может присылать напоминания. Откройте приложение по адресу вашего сервера.',
      install: 'На айфоне напоминания работают, только если приложение добавлено на экран «Домой».',
      installSteps: ['В браузере Сафари нажмите «Поделиться».', 'Выберите «На экран „Домой“».', 'Откройте приложение с экрана «Домой», введите ключ синхронизации в настройках и вернитесь сюда.'],
      unsupported: 'Этот браузер не принимает напоминания. На айфоне нужна версия системы 16.4 или новее.',
      denied: 'Уведомления запрещены. На айфоне откройте «Настройки», «Уведомления», найдите приложение и разрешите их. Затем вернитесь сюда.',
      failed: 'Не получилось. Проверьте связь и попробуйте снова.', notNow: 'Не сейчас',
      startTitle: (name, time) => `${name}, ${time}`, startBody: until => `До ${until}`,
      endTitle: (name, n) => `${name}: осталось ${n} мин`, endBody: until => `Ещё не отмечен. Время закончится в ${until}.`,
      ishaTitle: name => `${name} ещё не отмечен`, ishaBody: middle => `Середина ночи в ${middle}.`,
    },
    sunriseEnds: 'Восход, конец фаджра',
    marks: { ontime: 'Вовремя', late: 'Позже', missed: 'Пропущен', madeup: 'Восполнен' }, clear: 'Сбросить', notMarked: 'Не отмечен',
    nowUntil: time => `Сейчас, до ${time}`,
    inTime: (h, m) => `через ${[h && `${h} ч`, (m || !h) && `${m} мин`].filter(Boolean).join(' ')}`,
    nextIn: (name, h, m) => `${name} через ${[h && `${h} ч`, (m || !h) && `${m} мин`].filter(Boolean).join(' ')}`,
    ofFive: n => `Совершено ${n} из 5`,
    fromYesterday: name => `${name}, вчерашний`,
    yesterdayOpen: n => `Вчера не отмечено: ${n}`,
    restOnTime: 'Остальные были вовремя', restMarked: 'Отмечено вовремя', addedToMakeUp: 'Добавлено к намазам, которые нужно восполнить',
    whereTitle: 'Где вы совершаете намаз?', whereLead: 'Чтобы показать время намаза. Оно вычисляется на этом устройстве. Отмечать намазы ниже можно уже сейчас.',
    useLocation: 'Определить моё место', locating: 'Определяем место…', myLocation: 'Моё место',
    locationFailed: 'Не удалось определить место. Разрешите доступ в настройках браузера или выберите город.',
    city: 'Город', chooseCity: 'Выберите город', noTimes: 'Для этого места время намаза вычислить нельзя. Выберите другой метод или город.',
    method: 'Метод расчёта',
    methods: {
      uzbekistan: 'Узбекистан', mwl: 'Всемирная исламская лига', russia: 'Россия', turkey: 'Турция (Диянет)', ummalqura: 'Умм аль-Кура, Мекка', dubai: 'Дубай',
      qatar: 'Катар', egypt: 'Египет', karachi: 'Карачи', singapore: 'Сингапур, Малайзия, Индонезия', moonsighting: 'Комитет наблюдения за луной', isna: 'Северная Америка',
    },
    asrSchool: 'Аср по мазхабу', asrHanafi: 'Ханафитский', asrStandard: 'Стандартный (шафиитский, маликитский, ханбалитский)',
    adjust: 'Как в вашей мечети', adjustLead: 'Если время отличается от расписания вашей мечети, сдвиньте его на несколько минут.',
    earlier: name => `${name}: на минуту раньше`, later: name => `${name}: на минуту позже`,
    nothingOwed: 'Восполнять нечего', owedLead: 'Пропущенные намазы считаются здесь, пока вы их не восполните.',
    left: n => `Осталось ${n.toLocaleString('ru')}`, madeOne: 'Восполнен один', madeOneOf: name => `Восполнить один: ${name}`, madeUp: name => `${name} восполнен`,
    before: 'Пропущено до этого приложения', beforeLead: 'Если хотите считать их здесь, укажите, сколько осталось восполнить.',
    onTimeOf: (n, total) => `Вовремя ${n} из ${total}`, nothingMarked: 'В этом месяце ничего не отмечено.',
    mostMissed: name => `Чаще всего вы пропускаете ${name}.`,
    inARow: n => `Все пять вовремя, дней подряд: ${n}`,
    lateOrMadeUp: 'Позже или восполнен', byPrayer: 'По намазам',
    owedTotal: n => `Нужно восполнить ${n.toLocaleString('ru')} ${plural(n, 'намаз', 'намаза', 'намазов')}`,
    calc: {
      lead: 'Не знаете, сколько? Выберите две даты и посмотрите.',
      total: n => `${n.toLocaleString('ru')} ${plural(n, 'намаз', 'намаза', 'намазов')}`,
      days: n => `${n.toLocaleString('ru')} ${plural(n, 'день', 'дня', 'дней')}${n === 1 ? '' : ', включая обе даты'}`,
      already: n => `Ещё ${n.toLocaleString('ru')} уже отмечено или добавлено, поэтому второй раз не считается.`,
      which: 'Какие были пропущены', share: 'Примерно какая часть', shares: { 100: 'Все', 75: '3 из 4', 50: 'Половина', 25: '1 из 4' },
      leaveOut: 'Сколько дней не считать', leaveOutHint: 'Дни в это время, которые не нужно учитывать, по любой причине.',
      replace: n => `Заменить числа, которые я ввожу вручную (${n.toLocaleString('ru')})`,
      periods: 'Добавленные периоды', change: 'Изменить период', madeUp: n => `Из них уже восполнено: ${n.toLocaleString('ru')}`,
    },
  },

  fasting: {
    title: 'Пост', calendar: 'Календарь', prayers: 'Намазы', fasts: 'Посты',
    ramadan: 'Рамадан', ramadanOf: year => `Рамадан ${year}`,
    ramadanIn: n => `Рамадан через ${n} ${plural(n, 'день', 'дня', 'дней')}`, days: n => `${n} ${plural(n, 'день', 'дня', 'дней')}`, until: date => `до ${date}`,
    day: n => `День ${n}`, ofDays: n => `из ${n}`, dayOf: (n, total) => `День ${n} из ${total} Рамадана`,
    hours: (from, to) => `Пост с ${from} до ${to}`,
    todayTitle: 'Вы сегодня поститесь?',
    marks: { fasted: 'Пост соблюдён', missed: 'Пропущен', out: 'Не считать', makeup: 'Восполняю пост', extra: 'Добровольный пост' },
    legend: { fasted: 'Соблюдён', missed: 'Пропущен', out: 'Не считается', makeup: 'Восполнен', extra: 'Добровольный' },
    help: 'Пропущенный день добавляется к постам, которые нужно восполнить. «Не считать» — день не учитывается совсем.',
    addedToMakeUp: 'Добавлено к постам, которые нужно восполнить',
    openDays: n => `Не отмечено дней до сегодня: ${n}`, fillAll: 'Все эти дни был пост', filled: 'Отмечено: пост соблюдён',
    dates: 'Даты', changeDates: 'Изменить даты', datesLead: 'Рассчитано заранее. В вашей стране Рамадан может начаться на день раньше или позже. Если дата отличается, сдвиньте первый день.',
    firstDay: 'Первый день', earlier: 'На день раньше', later: 'На день позже', length: 'Длительность',
    missedInAll: 'Всего пропущено', fillRest: n => `Остальные ${n}: пост соблюдён`,
    ramadans: 'Ваши Рамаданы', ramadansLead: 'Откройте, чтобы исправить даты или число пропущенных дней.', inRamadan: 'Рамадан', notMarked: 'не отмечено', missedCount: n => `Пропущено ${n}`,
    owed: n => `Нужно восполнить ${n} ${plural(n, 'пост', 'поста', 'постов')}`, nothingOwed: 'Восполнять нечего', countMissed: 'Посчитать пропущенные посты',
    owedLead: 'Пропущенные дни Рамадана считаются здесь, пока вы их не восполните.',
    madeOne: 'Восполнен один пост', whichDay: 'В какой день вы постились?', yesterday: 'Вчера', anotherDay: 'Другой день', madeUp: 'Пост восполнен',
    dayInRamadan: 'Этот день в Рамадане. Выберите другой.', dayTaken: 'Этот день уже отмечен.', dayFuture: 'Этот день ещё не наступил.',
    calcLead: 'Не знаете, сколько? Выберите две даты и посмотрите каждый Рамадан между ними.',
    total: n => `${n} ${plural(n, 'пост', 'поста', 'постов')}`, count: n => `${n} ${plural(n, 'Рамадан', 'Рамадана', 'Рамаданов')}`, none: 'Между этими датами не было Рамадана.',
    each: 'Одно число для каждого', eachLead: 'Все дни считаются пропущенными. Уменьшите числа, если в какие-то дни вы постились.', alreadyAdded: 'Уже добавлен',
    replace: n => `Заменить число, которое я ввожу вручную (${n})`,
    before: 'Сколько постов осталось с прежних лет', beforeLead: 'Если вы знаете число, просто введите его.',
  },
  calc: {
    title: 'Рассчитать по датам', lead: 'Выберите первый и последний день. Считаются оба.', from: 'С какого дня', to: 'По какой день',
    problems: { order: 'Первый день позже последнего.', future: 'Выберите даты не позже вчерашней. Сегодняшний день ещё не закончился.', old: 'Выберите даты начиная с 1920 года.' },
    add: 'Добавить к восполнению', added: 'Добавлено к восполнению', save: 'Сохранить', saved: 'Сохранено',
  },
  cities: {
    tashkent: 'Ташкент', samarkand: 'Самарканд', bukhara: 'Бухара', andijan: 'Андижан', namangan: 'Наманган', fergana: 'Фергана', kokand: 'Коканд',
    jizzakh: 'Джизак', gulistan: 'Гулистан', navoi: 'Навои', karshi: 'Карши', termez: 'Термез', urgench: 'Ургенч', nukus: 'Нукус',
    mecca: 'Мекка', medina: 'Медина', almaty: 'Алматы', astana: 'Астана', bishkek: 'Бишкек', dushanbe: 'Душанбе', ashgabat: 'Ашхабад',
    moscow: 'Москва', petersburg: 'Санкт-Петербург', kazan: 'Казань', istanbul: 'Стамбул', dubai: 'Дубай', doha: 'Доха', cairo: 'Каир',
    karachi: 'Карачи', delhi: 'Дели', kualalumpur: 'Куала-Лумпур', jakarta: 'Джакарта', seoul: 'Сеул', london: 'Лондон', berlin: 'Берлин', paris: 'Париж', newyork: 'Нью-Йорк',
  },

  errors: {
    offline: 'Нет связи. Изменения сохранены здесь и синхронизируются позже.',
    wrongKey: 'Сервер не принял этот ключ синхронизации. Проверьте его и подключитесь снова.',
    noKey: 'На сервере ещё не задан SYNC_KEY. Задайте его и подключитесь снова.',
    server: status => `Сервер ответил неправильно (${status}). Изменения сохранены здесь.`,
    notBackup: 'Этот файл не является копией Secretary. Выберите файл с именем secretary-….json.',
    damaged: 'Эта копия повреждена. Ничего не изменилось. Попробуйте более раннюю.',
  },
}
