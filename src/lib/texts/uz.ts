// Uzbek in the Latin letters of the 2026 law: ö, ğ, ş, ç.
import type { Span } from '../dates'
import type { Texts } from './en'

// Browsers have no month and weekday names for Uzbek in Latin letters.
const MONTHS = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']
const DAYS = ['yakşanba', 'duşanba', 'seşanba', 'çorşanba', 'payşanba', 'juma', 'şanba']

const upper = (s: string) => s.replace(/^./, c => c.toUpperCase())
const two = (n: number) => String(n).padStart(2, '0')
const dayMonth = (d: Date) => `${d.getDate()}-${MONTHS[d.getMonth()]}`
const week = (p: Span) => p.start.getMonth() === p.last.getMonth()
  ? `${p.start.getDate()}–${dayMonth(p.last)}` : `${dayMonth(p.start)} – ${dayMonth(p.last)}`

function label(p: Span): string {
  if (p.h === 'later') return 'Keyingi 5–10 yil'
  if (p.h === 'year') return p.key
  if (p.h === 'day') return `${dayMonth(p.start)}, ${DAYS[p.start.getDay()]}`
  return p.h === 'month' ? `${p.start.getFullYear()}-yil ${MONTHS[p.start.getMonth()]}` : week(p)
}
const UNIT = { week: 'hafta', month: 'oy', year: 'yil' }
function within(p: Span): string {
  if (p.h === 'later') return 'keyinroq'
  if (p.near === undefined) return label(p)
  if (p.h === 'day') return ['keça', 'bugun', 'ertaga'][p.near + 1]!
  return `${['ötgan', 'şu', 'keyingi'][p.near + 1]} ${UNIT[p.h]}`
}
const name = (p: Span) => upper(within(p))
/** The form that takes an ending: "ertangi kun" + "ga". */
function stem(p: Span): string {
  if (p.h === 'later') return 'keyingi 5–10 yil'
  if (p.h === 'day' && p.near === 1) return 'ertangi kun'
  if (p.near !== undefined || p.h === 'day' || p.h === 'month') return within(p)
  return p.h === 'week' ? `${week(p)} haftasi` : `${p.key}-yil`
}
const to = (p: Span) => upper(`${stem(p)}ga`)
const list = (l: string[]) => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} va ${l.at(-1)}`

export const uz: Texts = {
  label, name, within,
  moved: p => `${to(p)} köçirildi`,
  move: p => `${to(p)} köçiriş`,
  from: p => `${upper(stem(p))}dan qolgan`,
  addedTo: p => `${to(p)} qöşildi`,
  addFor: (p, goal) => p.h === 'later' ? `${goal ? 'Maqsad' : 'Vazifa'} qöşiş` : `${to(p)} ${goal ? 'maqsad' : 'vazifa'} qöşiş`,
  years5to10: '5–10 yil',
  weekdays: ['Du', 'Se', 'Ço', 'Pa', 'Ju', 'Şa', 'Ya'],
  monthShort: d => MONTHS[d.getMonth()]!.slice(0, 3),
  stamp: d => `${dayMonth(d)}, ${two(d.getHours())}:${two(d.getMinutes())}`,
  number: n => n.toLocaleString('ru'),
  dayMonth,
  range: (a, b) => `${a.getFullYear()}-yil ${dayMonth(a)} – ${a.getFullYear() === b.getFullYear() ? '' : `${b.getFullYear()}-yil `}${dayMonth(b)}`,

  areas: { faith: 'Iymon', health: 'Salomatlik', family: 'Oila', learning: 'Bilim', work: 'Iş', money: 'Pul', business: 'Biznes' },
  scores: ['Qarovsiz', 'Sust', 'Örta', 'Yaxşi', 'A’lo'],
  questions: {
    proud: 'Nimadan eng köp minnatdorsiz va nima bilan faxrlanasiz?',
    hard: 'Nima qiyin böldi va uni qanday yengdingiz?',
    learned: 'Özingiz haqingizda nimani bilib oldingiz?',
    people: 'Sizga kim yordam berdi va kimga köproq vaqt ajratiş kerak?',
    leave: 'Qaysi odat yoki taşviş ortda qoladi?',
  },

  add: 'Qöşiş', back: 'Orqaga', next: 'Keyingi', close: 'Yopiş', cancel: 'Bekor qiliş', undo: 'Qaytariş', home: 'Asosiy', backToMenu: 'Menyuga qaytiş',
  when: 'Qaçon', none: 'Yöq', today: 'Bugun', settings: 'Sozlamalar', syncProblem: 'Sinxronlaşda muammo',
  servesGoal: 'Qaysi maqsad uçun', area: 'Hayot sohasi', noArea: 'Sohasiz', newGoalArea: 'Yangi maqsad sohasi',
  storageFull: 'Qurilmada joy qolmadi, şuning uçun yangi özgarişlar saqlanmayapti. Sozlamalarda nusxa saqlang, keyin joy böşating.',

  planner: 'Rejalar', plan: 'Reja', review: 'Yakun', goals: 'Maqsadlar', newButton: 'Yangi',
  nothingToday: 'Bugunga reja yöq', allDoneToday: 'Bugungi işlar bajarildi',
  openToday: (open, percent) => `Bugun ${open} ta vazifa qoldi, ${percent}% bajarildi`,
  openCount: n => `${n} ta vazifa qoldi`,
  plansByPeriod: 'Davrlar böyiça rejalar', daysOfWeek: 'Hafta kunlari',
  gonePercent: n => `${n}% ötdi`, donePercent: n => `${n}% bajarildi`, noPlans: 'Reja yöq',
  continueReview: year => `${year}-yil yakunini davom ettiriş`,
  startReview: year => `${year}-yilni yakunlang, ${year + 1}-yilni boşlang`,
  reviewInvite: 'Ötgan yilga nazar taşlang, keyin yangi yil uçun maqsad qöying.',
  periodLength: 'Davr uzunligi',
  tabs: { day: 'Kun', week: 'Hafta', month: 'Oy', year: 'Yil', later: '5–10 yil' },
  previousPeriod: { day: 'Oldingi kun', week: 'Oldingi hafta', month: 'Oldingi oy', year: 'Oldingi yil', later: 'Orqaga' },
  nextPeriod: { day: 'Keyingi kun', week: 'Keyingi hafta', month: 'Keyingi oy', year: 'Keyingi yil', later: 'Keyingi' },
  now: 'Hozir', laterLead: 'Hayotingizni qanday körmoqçisiz? Yillik maqsadlar şunga xizmat qilişi mumkin.',
  notes: 'Qaydlar', notesHint: 'Nima yaxşi böldi, nimani özgartiriş kerak', laterNotesHint: 'Bular siz uçun nega muhim',

  editItem: title => `Tahrirlaş: ${title}`,
  reorder: (title, n, total) => `Tartibini özgartiriş: ${title}, ${total} tadan ${n}-si`,
  forGoal: title => `Maqsad: ${title}`,
  byYear: year => `${year}-yilgaça`,
  stepsDone: (done, total) => `${total} qadamdan ${done} tasi`,
  done: 'Bajarildi', notDone: 'Bajarilmadi', letGo: 'Voz keçildi', carriedForward: 'Keyinga köçirildi',
  editTask: 'Vazifani tahrirlaş', editGoal: 'Maqsadni tahrirlaş', name_: 'Nomi', description: 'Tavsif', date: 'Sana', reachBy: 'Qaysi yilgaça erişiş kerak',
  carryTo: year => `${year}-yilga köçiriş`, carriedTo: year => `${year}-yilga köçirildi`,
  doToday: 'Bugun bajariş', letItGo: 'Voz keçiş', makeActive: 'Rejaga qaytariş', activeAgain: 'Rejaga qaytarildi',
  delete: 'Öçiriş', deleted: 'Öçirildi',
  howMuchDone: 'Qança qismi bajarildi',
  countedFromSteps: (done, total) => `Qadamlar böyiça: ${total} tadan ${done} tasi bajarildi`,
  newPlan: 'Yangi reja', whatToDo: 'Nima qilmoqçisiz?', descriptionOptional: 'Tavsif (ixtiyoriy)',

  inReview: year => `${year}-yil yakuni`,
  reviewSteps: year => ['Nimalar böldi', 'Hayot sohalari', 'Savollar', `${year + 1}-yil rejasi`, 'Xulosa'],
  stepOf: (n, total, step) => `${total} qadamdan ${n}-qadam: ${step}`,
  nextStep: step => `Keyingi: ${step}`,
  rateLead: year => `${year}-yil har bir sohada qanday ötdi?`,
  questionsLead: 'Qisqa javob ham yetadi. Yozganingiz darhol saqlanadi.',
  whatYouDid: year => `${year}-yilda nimalar qildingiz`,
  whatYouDidLead: 'Katta-kiçik hamma iş. Suratlar, taqvim va tölovlar tarixi eslaşga yordam beradi.',
  somethingDone: 'Qilgan işingiz', remove: 'Olib taşlaş', removed: 'Olib taşlandi', removeItem: title => `Olib taşlaş: ${title}`,
  unfinished: 'Qilmoqçi bölib, tugatmagan işlaringiz',
  unfinishedLead: year => `Har birini qöşing va qaror qiling: u ${year}-yilda ham muhimmi?`,
  somethingUnfinished: 'Tugallanmagan iş',
  carryItem: (title, year) => `${year}-yilga köçiriş: ${title}`,
  letItemGo: title => `Voz keçiş: ${title}`,
  itemIsDone: title => `Bajarganman: ${title}`,
  iDidIt: 'Bajarganman', markedDone: 'Bajarilgan deb belgilandi',
  intention: year => `${year}-yil uçun niyatingiz`,
  intentionHint: 'Bitta gap. U yil böyi «Bugun» sahifasining tepasida turadi.',
  goalsFor: year => `${year}-yil maqsadlari`,
  lowScores: areas => `Past baholangan sohalar: ${list(areas).toLowerCase()}.`,
  goalsLead: 'Amalga oşadigan bir neçta maqsad uzun röyxatdan yaxşiroq.',
  firstSteps: 'Yanvardagi birinçi qadamlar',
  firstStepsLead: 'Bu oy har bir maqsadga nima yaqinlaştiradi? Qadamlar yanvar rejasida körinadi.',
  firstStepFor: title => `Birinçi qadam: ${title}`,
  doneIn: year => `${year}-yilda bajarildi`, areasTitle: 'Hayot sohalari',
  intentionFor: year => `${year}-yil uçun niyat`,
  summaryEmpty: ['Bu yerda hali heç narsa yöq. Boşlang:', '«Nimalar böldi»', '.'],
  summaryText: 'Nusxalaş uçun xulosa matni', copySummary: 'Xulosani nusxalaş', summaryCopied: 'Xulosa nusxalandi',
  openYear: year => `${year}-yilni oçiş`,
  finishReview: year => `${year}-yilni yakunlaş`, reviewFinished: year => `${year}-yil yakunlandi`,

  language: 'Til', sameAsDevice: 'Qurilmadagidek',
  sync: 'Sinxronlaş', syncing: 'Sinxronlanmoqda…', waitingSync: 'Birinçi sinxronlaş kutilmoqda.',
  upToDate: when => `Hammasi sinxronlangan. Oxirgi marta: ${when}.`,
  noServer: 'Ilovaning bu nusxasida server yöq, şuning uçun rejalar şu qurilmada qoladi. Boşqa qurilmaga ötkaziş uçun nusxa saqlang.',
  syncNow: 'Hozir sinxronlaş',
  connectLead: 'Ma’lumotlaringizni barça qurilmalarda köriş uçun hisobga kiring. Hozir ular faqat şu qurilmada.',
  syncKey: 'Sinxronlaş kaliti', connect: 'Ulaş',
  backupFile: 'Zaxira nusxa', lastSaved: when => `Oxirgi nusxa: ${when}.`, neverSaved: 'Bu qurilmada hali nusxa saqlamagansiz.',
  keepCopy: 'Nusxani boşqa joyda ham saqlang.',
  saveBackup: 'Nusxa saqlaş', restoreFile: 'Fayldan tiklaş', backupRestored: 'Nusxa tiklandi',
  serverBackups: 'Serverdagi nusxalar',
  serverBackupsLead: 'Server ilovadan foydalangan har bir kuningiz boşidagi nusxani saqlaydi: oxirgi 30 ta şunday kun uçun.',
  showServerBackups: 'Serverdagi nusxalarni körsatiş', noServerBackups: 'Hali yöq. Birinçisi keyingi sinxronlaşda paydo böladi.',
  records: n => `${n} ta yozuv`,
  restore: 'Tiklaş', restoreFrom: from => `Tiklaş: ${from}`,
  replaceTitle: 'Hammasi almaştirilsinmi?', replaceButton: 'Hammasini almaştiriş',
  size: n => `Unda ${n} ta reja va maqsad bor`,
  replaceText: (from, size) => `Nusxa (${from}) ilovadagi hamma narsaning örnini egallaydi. ${size}. Buni darhol qaytariş mumkin.`,

  prayer: {
    title: 'Namoz', history: 'Tarix', makeUp: 'Qazo', times: 'Vaqtlar',
    names: { fajr: 'Bomdod', sunrise: 'Quyoş', dhuhr: 'Peşin', asr: 'Asr', maghrib: 'Şom', isha: 'Xufton' },
    remind: {
      title: 'Eslatmalar', lead: 'Namoz vaqti kirganda xabar keladi. Belgilamagan bölsangiz, vaqt tugaşiga yaqin yana bir marta eslatiladi. Ramazonda bomdoddan oldin va quyoş botganda ham.',
      turnOn: 'Eslatmalarni yoqiş', turningOn: 'Yoqilmoqda…', turnOff: 'Bu qurilmada öçiriş', on: 'Bu qurilmada eslatmalar yoqilgan.',
      test: 'Sinov xabari yuboriş', testSent: 'Yuborildi. Xabar bir neça soniyada keladi.', testTitle: 'Eslatmalar işlayapti', testBody: 'Har bir namoz haqida şunday xabar olasiz.',
      atStart: 'Namoz vaqti kirganda', before: 'Belgilanmagan bölsa, vaqti tugaşidan oldin', never: 'Heç qaçon', minutes: n => `${n} daqiqa oldin`,
      suhoor: 'Ramazonda, bomdoddan oldin', sunset: 'Ramazonda, quyoş botganda', fastingNote: 'Qoldirilgan yoki hisobga olinmagan kunlarda röza eslatmalari kelmaydi. Sizda Ramazon boşqa kuni boşlansa, Röza bölimida sanalarini özgartiring.',
      suhoorTitle: time => `Saharlik ${time} da tugaydi`, suhoorBody: (n, day, total) => `${n} daqiqa qoldi. Ramazonning ${total} kunidan ${day}-kuni.`,
      sunsetTitle: time => `Iftorlik vaqti, ${time}`, sunsetBody: (name, until) => `${name} ${until} gaça.`,
      which: 'Namozlar', ishaNote: 'Xufton uçun ikkinçi eslatma bomdoddan oldin emas, yarim tundan oldin keladi.',
      needsPlace: 'Vaqtlarni biliş uçun avval qayerda namoz öqişingizni tanlang.', choosePlace: 'Joyni tanlaş',
      needsSync: 'Eslatmalar serverdan keladi. Avval hisobingizga kiring.',
      needsServer: 'Ilovaning bu nusxasida server yöq, şuning uçun eslatma yubora olmaydi. Ilovani öz serveringiz manzilida oçing.',
      install: 'iPhone’da eslatmalar faqat ilova asosiy ekranga qöşilganda işlaydi.',
      installSteps: ['Safari brauzerida ulaşiş tugmasini bosing.', 'Ekranga qöşiş bandini tanlang.', 'Ilovani ekrandan oçing, hisobingizga kiring va şu yerga qayting.'],
      unsupported: 'Bu brauzer eslatmalarni qabul qila olmaydi. iPhone uçun iOS 16.4 yoki yangiroq versiya kerak.',
      denied: 'Bildirişnomalar taqiqlangan. iPhone sozlamalarida bildirişnomalar bölimidan ilovani topib, ruxsat bering. Keyin şu yerga qayting.',
      failed: 'Bajarilmadi. Aloqani tekşirib, qayta urinib köring.', notNow: 'Hozir emas',
      startTitle: (name, time) => `${name}, ${time}`, startBody: until => `${until} gaça`,
      endTitle: (name, n) => `${name}: ${n} daqiqa qoldi`, endBody: until => `Hali belgilanmagan. Vaqti ${until} da tugaydi.`,
      ishaTitle: name => `${name} hali belgilanmagan`, ishaBody: middle => `Yarim tun ${middle} da.`,
    },
    sunriseEnds: 'Quyoş, bomdod tugaydi',
    marks: { ontime: 'Vaqtida', late: 'Keçikib', missed: 'Qoldirilgan', madeup: 'Qazosi öqilgan' }, clear: 'Belgini oliş', notMarked: 'Belgilanmagan',
    nowUntil: time => `Hozir, ${time} gaça`,
    inTime: (h, m) => `${[h && `${h} soat`, (m || !h) && `${m} daqiqa`].filter(Boolean).join(' ')}dan keyin`,
    nextIn: (name, h, m) => `${name}ga ${[h && `${h} soat`, (m || !h) && `${m} daqiqa`].filter(Boolean).join(' ')} qoldi`,
    ofFive: n => `5 tadan ${n} tasi öqildi`,
    fromYesterday: name => `${name}, keçagi`,
    yesterdayOpen: n => `Keça ${n} ta namoz belgilanmagan`,
    restOnTime: 'Qolganlari vaqtida öqilgan', restMarked: 'Vaqtida deb belgilandi', addedToMakeUp: 'Qazo namozlarga qöşildi',
    whereTitle: 'Qayerda namoz öqiysiz?', whereLead: 'Namoz vaqtlarini körsatiş uçun. Ular şu qurilmada hisoblanadi. Namozlarni quyida hoziroq belgilaş mumkin.',
    useLocation: 'Joylaşuvimni aniqlaş', locating: 'Joylaşuv aniqlanmoqda…', myLocation: 'Mening joylaşuvim',
    locationFailed: 'Joylaşuvni aniqlab bölmadi. Brauzer sozlamalarida ruxsat bering yoki şaharni tanlang.',
    city: 'Şahar', chooseCity: 'Şaharni tanlang', noTimes: 'Bu joy uçun namoz vaqtini hisoblab bölmaydi. Boşqa usul yoki şaharni tanlang.',
    method: 'Hisoblaş usuli',
    methods: {
      uzbekistan: 'Özbekiston', mwl: 'Butunjahon islom ligasi', russia: 'Rossiya', turkey: 'Turkiya (Diyanet)', ummalqura: 'Umm al-Quro, Makka', dubai: 'Dubay',
      qatar: 'Qatar', egypt: 'Misr', karachi: 'Karaçi', singapore: 'Singapur, Malayziya, Indoneziya', moonsighting: 'Oyni kuzatiş qömitasi', isna: 'Şimoliy Amerika (ISNA)',
    },
    asrSchool: 'Asr mazhab böyiça', asrHanafi: 'Hanafiy', asrStandard: 'Standart (şofeiy, molikiy, hanbaliy)',
    adjust: 'Masjidingizga moslaş', adjustLead: 'Vaqt masjidingiz taqvimidan farq qilsa, uni bir neça daqiqaga suring.',
    earlier: name => `${name}: bir daqiqa oldin`, later: name => `${name}: bir daqiqa keyin`,
    nothingOwed: 'Qazo namoz yöq', owedLead: 'Qoldirilgan namozlar qazosi öqilgunça şu yerda sanaladi.',
    left: n => `${n.toLocaleString('ru')} ta qoldi`, madeOne: 'Bittasini öqidim', madeOneOf: name => `Bittasini öqidim: ${name}`, madeUp: name => `${name} qazosi öqildi`,
    before: 'Şu ilovadan oldin qoldirilganlar', beforeLead: 'Ularni ham şu yerda sanamoqçi bölsangiz, neçta qolganini kiriting.',
    onTimeOf: (n, total) => `${total} tadan ${n} tasi vaqtida`, nothingMarked: 'Bu oyda heç narsa belgilanmagan.',
    mostMissed: name => `Eng köp qoldiriladigan namoz: ${name}.`,
    inARow: n => `Ketma-ket ${n} kun beş vaqt namoz vaqtida öqildi`,
    lateOrMadeUp: 'Keçikib yoki qazo', byPrayer: 'Namozlar böyiça',
    owedTotal: n => `${n.toLocaleString('ru')} ta qazo namoz bor`,
    calc: {
      lead: 'Neçtaligini bilmaysizmi? Ikki sanani tanlang va köring.',
      total: n => `${n.toLocaleString('ru')} ta namoz`,
      days: n => `${n.toLocaleString('ru')} kun${n === 1 ? '' : ', ikkala sana ham kiradi'}`,
      already: n => `Yana ${n.toLocaleString('ru')} tasi allaqaçon belgilangan yoki qöşilgan, şuning uçun qayta sanalmaydi.`,
      which: 'Qaysi namozlar qoldirilgan', share: 'Taxminan qança qismi', shares: { 100: 'Hammasi', 75: '4 dan 3', 50: 'Yarmi', 25: '4 dan 1' },
      leaveOut: 'Hisobga olinmaydigan kunlar', leaveOutHint: 'Şu vaqt içida har qanday sabab bilan sanalmasligi kerak bölgan kunlar soni.',
      replace: n => `Özim kiritgan sonlar örniga yozilsin (${n.toLocaleString('ru')})`,
      periods: 'Qöşilgan davrlar', change: 'Davrni özgartiriş', madeUp: n => `Şulardan ${n.toLocaleString('ru')} tasining qazosi öqildi`,
    },
  },

  fasting: {
    title: 'Röza', calendar: 'Taqvim', prayers: 'Namozlar', fasts: 'Rözalar',
    ramadan: 'Ramazon', ramadanOf: year => `Ramazon ${year}`,
    ramadanIn: n => `Ramazonga ${n} kun qoldi`, days: n => `${n} kun`, until: date => `${date} gaça`,
    day: n => `${n}-kun`, ofDays: n => `jami ${n} kun`, dayOf: (n, total) => `Ramazonning ${total} kunidan ${n}-kuni`,
    hours: (from, to) => `Röza ${from} dan ${to} gaça`,
    todayTitle: 'Bugun röza tutyapsizmi?',
    marks: { fasted: 'Röza tutildi', missed: 'Qoldirildi', out: 'Hisobga olinmasin', makeup: 'Qazo röza', extra: 'Nafl röza' },
    legend: { fasted: 'Tutilgan', missed: 'Qoldirilgan', out: 'Hisobga olinmagan', makeup: 'Qazo', extra: 'Nafl' },
    help: 'Qoldirilgan kun qazo rözalarga qöşiladi. Hisobga olinmagan kun umuman sanalmaydi.',
    addedToMakeUp: 'Qazo rözalarga qöşildi',
    openDays: n => `Oldingi ${n} kun belgilanmagan`, fillAll: 'Hammasida röza tutilgan', filled: 'Röza tutildi deb belgilandi',
    dates: 'Sanalar', changeDates: 'Sanalarni özgartiriş', datesLead: 'Oldindan hisoblangan. Mamlakatingizda Ramazon bir kun oldin yoki keyin boşlanişi mumkin. Farq qilsa, birinçi kunni suring.',
    firstDay: 'Birinçi kun', earlier: 'Bir kun oldin', later: 'Bir kun keyin', length: 'Davomiyligi',
    missedInAll: 'Jami qoldirilgan', fillRest: n => `Qolgan ${n} kunda röza tutilgan`,
    ramadans: 'Ramazonlaringiz', ramadansLead: 'Sanalarini yoki qoldirilgan kunlar sonini tuzatiş uçun birini oçing.', inRamadan: 'Ramazon', notMarked: 'belgilanmagan', missedCount: n => `${n} kun qoldirilgan`,
    owed: n => `${n} ta qazo röza bor`, nothingOwed: 'Qazo röza yöq', countMissed: 'Qoldirilgan rözalarni hisoblaş',
    owedLead: 'Ramazonda qoldirilgan kunlar qazosi tutilgunça şu yerda sanaladi.',
    madeOne: 'Bitta qazo röza tutdim', whichDay: 'Qaysi kuni tutdingiz?', yesterday: 'Keça', anotherDay: 'Boşqa kun', madeUp: 'Qazo röza belgilandi',
    dayInRamadan: 'Bu kun Ramazonga töğri keladi. Boşqa kunni tanlang.', dayTaken: 'Bu kun allaqaçon belgilangan.', dayFuture: 'Bu kun hali kelmagan.',
    calcLead: 'Neçtaligini bilmaysizmi? Ikki sanani tanlang va orasidagi har bir Ramazonni köring.',
    total: n => `${n} ta röza`, count: n => `${n} ta Ramazon`, none: 'Bu sanalar orasida Ramazon bölmagan.',
    each: 'Har biri uçun bir xil son', eachLead: 'Hamma kun qoldirilgan deb olinadi. Röza tutgan kunlaringiz bölsa, sonlarni kamaytiring.', alreadyAdded: 'Allaqaçon qöşilgan',
    replace: n => `Özim kiritgan son örniga yozilsin (${n})`,
    before: 'Oldingi yillardan qolgan qazo rözalar', beforeLead: 'Sonini bilsangiz, şunçaki kiriting.',
  },
  calc: {
    title: 'Sanalar böyiça hisoblaş', lead: 'Birinçi va oxirgi kunni tanlang. Ikkalasi ham hisobga kiradi.', from: 'Birinçi kun', to: 'Oxirgi kun',
    problems: { order: 'Birinçi kun oxirgi kundan keyin turibdi.', future: 'Keçagi kungaça bölgan sanani tanlang. Bugun hali tugamagan.', old: '1920-yildan keyingi sanani tanlang.' },
    add: 'Qazoga qöşiş', added: 'Qazoga qöşildi', save: 'Saqlaş', saved: 'Saqlandi',
  },
  cities: {
    tashkent: 'Toşkent', samarkand: 'Samarqand', bukhara: 'Buxoro', andijan: 'Andijon', namangan: 'Namangan', fergana: 'Farğona', kokand: 'Qöqon',
    jizzakh: 'Jizzax', gulistan: 'Guliston', navoi: 'Navoiy', karshi: 'Qarşi', termez: 'Termiz', urgench: 'Urganç', nukus: 'Nukus',
    mecca: 'Makka', medina: 'Madina', almaty: 'Almati', astana: 'Ostona', bishkek: 'Bişkek', dushanbe: 'Duşanbe', ashgabat: 'Aşxobod',
    moscow: 'Moskva', petersburg: 'Sankt-Peterburg', kazan: 'Qozon', istanbul: 'Istanbul', dubai: 'Dubay', doha: 'Doha', cairo: 'Qohira',
    karachi: 'Karaçi', delhi: 'Dehli', kualalumpur: 'Kuala-Lumpur', jakarta: 'Jakarta', seoul: 'Seul', london: 'London', berlin: 'Berlin', paris: 'Parij', newyork: 'Nyu-York',
  },

  account: {
    title: 'Hisob', signIn: 'Kiriş', of: name => `Hisob: ${name}`,
    lead: 'Reja, namoz va rözalaringiz barça qurilmalaringizda.', name: 'Ism', password: 'Parol', busy: 'Bir daqiqa…', show: 'Parolni körsatiş',
    adds: 'Bu qurilmadagi ma’lumotlar hisobingizga qöşiladi.',
    noAccount: 'Hisobingiz yöqmi? Ilovani sozlagan odamdan taklif havolasini sörang. Hisobsiz ham foydalaniş mumkin, lekin faqat şu qurilmada.',
    forgot: 'Parolni unutdingizmi? U sizga yangi parol uçun havola yubora oladi.',
    keyTitle: 'Birinçi kiriş, server kaliti bilan', keyLead: 'Serverni boşqaradigan odam uçun: SYNC_KEY bilan bir marta ulaning, keyin ism va parol tanlang.',
    signedInAs: name => `${name} sifatida kirgansiz`,
    chooseTitle: 'Ism va parol tanlang', chooseLead: 'Siz server kaliti bilan ulangansiz. Ism va parol boşqa qurilmalarda kiriş va oilangizni taklif qiliş uçun kerak.',
    atLeast: n => `Kamida ${n} ta belgi.`, save: 'Saqlaş',
    changePassword: 'Parolni özgartiriş', current: 'Joriy parol', newPassword: 'Yangi parol', changed: 'Parol özgardi. Boşqa qurilmalarda qayta kiriş kerak.',
    signOut: 'Çiqiş', signOutTitle: 'Bu qurilmada hisobdan çiqasizmi?', signOutText: 'Ma’lumotlar hisobingizda qoladi va bu qurilmadan öçiriladi.', signOutNow: 'Hozir çiqiş',
    unsaved: n => `${n} ta özgariş hali hisobingizda yöq va yöqoladi. Internetga ulanib, qayta urinib köring.`,
    unreachable: 'Serverga ulanib bölmadi. Aloqa bölganda qayta urinib köring.', signOutAnyway: 'Çiqiş va ulardan voz keçiş', signOutOffline: 'Baribir çiqiş',
    family: 'Oila', familyLead: 'Har kimning öz hisobi bor. Ilovada heç kim boşqaning ma’lumotlarini körmaydi.', nobody: 'Hozirça boşqa heç kim yöq.',
    invite: 'Taklif qiliş', inviteTitle: 'Taklif havolasi', inviteLead: 'Bu havolani bitta odamga yuboring. U 7 kun içida bir marta işlaydi.',
    resetLink: 'Parol havolasi', resetLinkFor: name => `Yangi parol havolasi: ${name}`, resetLead: name => `Bu havola orqali ${name} yangi parol qöyadi. U 7 kun içida bir marta işlaydi.`,
    share: 'Ulaşiş', copy: 'Nusxalaş', copied: 'Havola nusxalandi', link: 'Havola',
    removeTitle: name => `${name} öçirilsinmi?`, removeText: 'Bu odamning hisobi va serverdagi barça ma’lumotlari öçiriladi. Buni qaytarib bölmaydi.',
    joinTitle: 'Siz taklif qilindingiz', joinLead: 'Öz reja, namoz va rözalaringiz uçun ism va parol tanlang. Ular boşqa qurilmalarda kiriş uçun kerak böladi.', join: 'Hisob yaratiş',
    resetTitle: name => `Yangi parol: ${name}`, setPassword: 'Parolni qöyiş',
    installTitle: 'Asosiy ekranga qöşing', install: 'Safari brauzerida ulaşiş tugmasini, keyin ekranga qöşiş bandini bosing. Ilovani öşa yerdan oçib, şu ism va parol bilan yana bir marta kiring: örnatilgan ilovada ma’lumotlarning öz nusxasi böladi.',
  },

  errors: {
    offline: 'Aloqa yöq. Özgarişlar şu yerda saqlandi va keyinroq sinxronlanadi.',
    wrongLogin: 'Ism yoki parol notöğri.',
    wrongCurrent: 'Joriy parol notöğri.',
    tooMany: minutes => `Urinişlar juda köp. ${minutes} daqiqadan keyin qayta urinib köring.`,
    nameTaken: 'Bu ism band. Boşqasini tanlang.',
    badInvite: 'Bu taklif işlatilgan yoki eskirgan. Yangi havola sörang.',
    signedOut: 'Hisobdan çiqilgan. Sinxronlaş uçun qayta kiring. Ma’lumotlaringiz şu qurilmada turibdi.',
    otherPerson: 'Bu qurilmada boşqa odamning ma’lumotlari bor. Avval u hisobidan çiqişi kerak.',
    wrongKey: 'Server bu kalitni qabul qilmadi. Uni tekşirib, qayta ulang.',
    noKey: 'Serverda hali SYNC_KEY belgilanmagan. Uni belgilab, qayta ulang.',
    server: status => `Server notöğri javob berdi (${status}). Özgarişlar şu yerda saqlandi.`,
    notBackup: 'Bu fayl Secretary nusxasi emas. Nomi secretary-….json bölgan faylni tanlang.',
    damaged: 'Bu nusxa buzilgan. Heç narsa özgarmadi. Eskiroq nusxani sinab köring.',
  },
}
