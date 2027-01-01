import type { Horizon, Span } from '../dates'

const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('en-GB', o)
const short = { day: 'numeric', month: 'short' } as const

function label(p: Span): string {
  if (p.h === 'later') return 'The next 5 to 10 years'
  if (p.h === 'year') return p.key
  if (p.h === 'day') return fmt(p.start, { weekday: 'long', day: 'numeric', month: 'long' })
  if (p.h === 'month') return fmt(p.start, { month: 'long', year: 'numeric' })
  return `${fmt(p.start, short)} to ${fmt(p.last, short)}`
}
function name(p: Span): string {
  if (p.h === 'later') return 'Later'
  if (p.near === undefined) return label(p)
  if (p.h === 'day') return ['Yesterday', 'Today', 'Tomorrow'][p.near + 1]!
  return `${['Last', 'This', 'Next'][p.near + 1]} ${p.h}`
}
/** For the middle of a sentence: "tomorrow", but "February 2027". */
const inside = (p: Span) => p.h !== 'later' && p.near === undefined ? label(p) : name(p).toLowerCase()

/** The texts every language must have. Write whole phrases: word order and endings differ. */
export const en = {
  // Dates and periods
  label, name,
  within: inside,
  moved: (p: Span) => `Moved to ${inside(p)}`,
  move: (p: Span) => `Move to ${inside(p)}`,
  from: (p: Span) => `From ${inside(p)}`,
  addedTo: (p: Span) => `Added to ${p.h === 'later' ? 'the next 5 to 10 years' : inside(p)}`,
  addFor: (p: Span, goal: boolean) => `Add a ${goal ? 'goal' : 'task'}${p.h === 'later' ? '' : ` for ${inside(p)}`}`,
  years5to10: '5 to 10 years',
  /** Monday first. */
  weekdays: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
  monthShort: (d: Date) => fmt(d, { month: 'short' }),
  stamp: (d: Date) => d.toLocaleString('en-GB', { ...short, hour: '2-digit', minute: '2-digit' }),
  number: (n: number) => n.toLocaleString('en-GB'),
  dayMonth: (d: Date) => fmt(d, { day: 'numeric', month: 'long' }),
  /** Two days with their years. */
  range: (a: Date, b: Date) => `${fmt(a, a.getFullYear() === b.getFullYear() ? short : { ...short, year: 'numeric' })} to ${fmt(b, { ...short, year: 'numeric' })}`,

  // Areas and the review's questions, by the keys that are saved
  areas: { faith: 'Faith', health: 'Health', family: 'Family', learning: 'Learning', work: 'Work', money: 'Money', business: 'Business' },
  scores: ['Neglected', 'Weak', 'Fair', 'Good', 'Strong'],
  questions: {
    proud: 'What are you most grateful for and proud of?',
    hard: 'What was hard, and how did you get through it?',
    learned: 'What did you learn about yourself?',
    people: 'Who helped you, and who needs more of your time?',
    leave: 'Which habit or worry stays behind?',
  },

  // Used in many places
  add: 'Add', back: 'Back', next: 'Next', close: 'Close', cancel: 'Cancel', undo: 'Undo', home: 'Home', backToMenu: 'Back to menu',
  when: 'When', none: 'None', today: 'Today', settings: 'Settings', syncProblem: 'Sync problem',
  servesGoal: 'Serves the goal', area: 'Area of life', noArea: 'No area', newGoalArea: 'Area for the new goal',
  storageFull: 'This device is out of storage, so new changes are not saved. Save a backup in Settings, then free some space.',

  // Planner
  planner: 'Planner', plan: 'Plan', review: 'Review', goals: 'Goals', newButton: 'New',
  nothingToday: 'Nothing planned today', allDoneToday: 'All done today',
  openToday: (open: number, percent: number) => `${open} open today, ${percent}% done`,
  openCount: (n: number) => `${n} open`,
  plansByPeriod: 'Plans by period', daysOfWeek: 'Days of the week',
  gonePercent: (n: number) => `${n}% gone`, donePercent: (n: number) => `${n}% done`, noPlans: 'No plans',
  continueReview: (year: number) => `Continue your ${year} review`,
  startReview: (year: number) => `Close ${year}, open ${year + 1}`,
  reviewInvite: 'Look back at the year, then set your goals for the next one.',
  periodLength: 'Period length',
  tabs: { day: 'Day', week: 'Week', month: 'Month', year: 'Year', later: '5-10 years' } as Record<Horizon, string>,
  previousPeriod: { day: 'Previous day', week: 'Previous week', month: 'Previous month', year: 'Previous year', later: 'Back' } as Record<Horizon, string>,
  nextPeriod: { day: 'Next day', week: 'Next week', month: 'Next month', year: 'Next year', later: 'Next' } as Record<Horizon, string>,
  now: 'Now', laterLead: 'Where you want your life to be. Yearly goals can serve these.',
  notes: 'Notes', notesHint: 'What went well, what to change', laterNotesHint: 'Why these matter to you',

  // Items
  editItem: (title: string) => `Edit ${title}`,
  /** The label of the handle that sorts by hand. */
  reorder: (title: string, n: number, total: number) => `Reorder ${title}, ${n} of ${total}`,
  forGoal: (title: string) => `For ${title}`,
  byYear: (year: string) => `By ${year}`,
  stepsDone: (done: number, total: number) => `${done} of ${total} steps`,
  done: 'Done', notDone: 'Not done', letGo: 'Let go', carriedForward: 'Carried forward',
  editTask: 'Edit task', editGoal: 'Edit goal', name_: 'Name', description: 'Description', date: 'Date', reachBy: 'Reach it by (year)',
  carryTo: (year: string) => `Carry to ${year}`, carriedTo: (year: string) => `Carried to ${year}`,
  doToday: 'Do it today', letItGo: 'Let it go', makeActive: 'Make it active again', activeAgain: 'Active again',
  delete: 'Delete', deleted: 'Deleted',
  howMuchDone: 'How much is done',
  countedFromSteps: (done: number, total: number) => `Counted from its steps: ${done} of ${total} done`,
  newPlan: 'New plan', whatToDo: 'What do you want to do?', descriptionOptional: 'Description (optional)',

  // Year review
  inReview: (year: number) => `${year} in review`,
  reviewSteps: (year: number) => ['What happened', 'Areas of life', 'Questions', `Plan ${year + 1}`, 'Summary'],
  stepOf: (n: number, total: number, name: string) => `Step ${n} of ${total}: ${name}`,
  nextStep: (name: string) => `Next: ${name}`,
  rateLead: (year: number) => `How did each part of ${year} go?`,
  questionsLead: 'Short answers are fine. Everything saves as you type.',
  whatYouDid: (year: number) => `What you did in ${year}`,
  whatYouDidLead: 'Big or small. Your photos, calendar and bank history are good reminders.',
  somethingDone: 'Something you did', remove: 'Remove', removed: 'Removed', removeItem: (title: string) => `Remove ${title}`,
  unfinished: 'What you meant to do, but didn\'t finish',
  unfinishedLead: (year: number) => `Add each one, then decide: does it still matter in ${year}?`,
  somethingUnfinished: 'Something unfinished',
  carryItem: (title: string, year: string) => `Carry ${title} to ${year}`,
  letItemGo: (title: string) => `Let ${title} go`,
  itemIsDone: (title: string) => `${title} is done`,
  iDidIt: 'I did it', markedDone: 'Marked done',
  intention: (year: string) => `Your intention for ${year}`,
  intentionHint: 'One sentence. It stays at the top of Today all year.',
  goalsFor: (year: string) => `Goals for ${year}`,
  lowScores: (areas: string[]) => `You scored ${new Intl.ListFormat('en-GB').format(areas)} low.`,
  goalsLead: 'A few goals you\'ll keep beat a long list.',
  firstSteps: 'First steps in January',
  firstStepsLead: 'What would move each goal this month? Steps appear in your January plan.',
  firstStepFor: (title: string) => `First step for ${title}`,
  doneIn: (year: number) => `Done in ${year}`, areasTitle: 'Areas of life',
  intentionFor: (year: number) => `Intention for ${year}`,
  /** Before the link, the link, and after it. */
  summaryEmpty: ['Nothing here yet. Start with', 'what happened', '.'],
  summaryText: 'Summary text to copy', copySummary: 'Copy summary', summaryCopied: 'Summary copied',
  openYear: (year: number) => `Open ${year}`,
  finishReview: (year: number) => `Finish ${year} review`, reviewFinished: (year: number) => `${year} review finished`,

  // Settings
  language: 'Language', sameAsDevice: 'Same as device',
  sync: 'Sync', syncing: 'Syncing…', waitingSync: 'Waiting for the first sync.',
  upToDate: (when: string) => `Up to date. Last synced ${when}.`,
  noServer: 'This copy of the app has no server, so your plans stay on this device. Save a backup to move them to another one.',
  syncNow: 'Sync now',
  connectLead: 'Your data is only on this device. Sign in to see it on all your devices.',
  syncKey: 'Sync key', connect: 'Connect',
  backupFile: 'Backup file', lastSaved: (when: string) => `Last saved ${when}.`, neverSaved: 'You have not saved a backup on this device yet.',
  keepCopy: 'Keep a copy somewhere other than this device.',
  saveBackup: 'Save a backup', restoreFile: 'Restore from a file', backupRestored: 'Backup restored',
  serverBackups: 'Server backups',
  serverBackupsLead: 'The server keeps a copy from the start of each day you use the app, for the last 30 of those days.',
  showServerBackups: 'Show server backups', noServerBackups: 'None yet. The first one is made on your next sync.',
  records: (n: number) => `${n} ${n === 1 ? 'record' : 'records'}`,
  restore: 'Restore', restoreFrom: (name: string) => `Restore ${name}`,
  replaceTitle: 'Replace everything here?', replaceButton: 'Replace everything',
  size: (n: number) => `${n} ${n === 1 ? 'plan or goal' : 'plans and goals'}`,
  replaceText: (from: string, size: string) => `The backup from ${from} replaces what is in the app now. It has ${size}. You can undo this right after.`,

  // Prayer
  prayer: {
    title: 'Prayer', history: 'History', makeUp: 'To make up', times: 'Times',
    names: { fajr: 'Fajr', sunrise: 'Sunrise', dhuhr: 'Dhuhr', asr: 'Asr', maghrib: 'Maghrib', isha: 'Isha' },
    remind: {
      title: 'Reminders', lead: 'A notification when a prayer begins, and another near its end if you have not marked it. In Ramadan, also before Fajr and at sunset.',
      turnOn: 'Turn on reminders', turningOn: 'Turning on…', turnOff: 'Turn off on this device', on: 'Reminders are on for this device.',
      test: 'Send a test', testSent: 'Test sent. It should appear in a few seconds.', testTitle: 'Reminders work', testBody: 'You will hear about each prayer like this.',
      atStart: 'When a prayer begins', before: 'If it is not marked, before its time ends', never: 'Never', minutes: (n: number) => `${n} min before`,
      suhoor: 'In Ramadan, before Fajr', sunset: 'In Ramadan, at sunset', fastingNote: 'Days you mark as missed or left out have no fasting reminders. If Ramadan begins on another day where you live, change its dates in Fasting.',
      suhoorTitle: (time: string) => `Suhoor ends at ${time}`, suhoorBody: (n: number, day: number, total: number) => `${n} min left. Day ${day} of ${total} of Ramadan.`,
      sunsetTitle: (time: string) => `Time to break your fast, ${time}`, sunsetBody: (name: string, until: string) => `${name} is until ${until}.`,
      which: 'Prayers', ishaNote: 'For Isha, the second reminder comes before the middle of the night, not before Fajr.',
      needsPlace: 'First choose where you pray, so the times are known.', choosePlace: 'Choose a place',
      needsSync: 'Reminders come from the server. Sign in first.',
      needsServer: 'This copy of the app has no server, so it can\'t send reminders. Use the app at your own server\'s address.',
      install: 'On iPhone, reminders work only when the app is on the Home Screen.',
      installSteps: ['In Safari, tap the Share button.', 'Choose Add to Home Screen.', 'Open Secretary from the Home Screen, sign in, and come back here.'],
      unsupported: 'This browser can\'t receive reminders. On iPhone, they need iOS 16.4 or later.',
      denied: 'Notifications are blocked. On iPhone, open Settings, Notifications, Secretary, and allow them. Then come back here.',
      failed: 'That did not work. Check your connection and try again.', notNow: 'Not now',
      startTitle: (name: string, time: string) => `${name}, ${time}`, startBody: (until: string) => `Until ${until}`,
      endTitle: (name: string, n: number) => `${name}: ${n} min left`, endBody: (until: string) => `Not marked yet. Its time ends at ${until}.`,
      ishaTitle: (name: string) => `${name} is not marked yet`, ishaBody: (middle: string) => `The middle of the night is at ${middle}.`,
    },
    sunriseEnds: 'Sunrise, Fajr ends',
    marks: { ontime: 'On time', late: 'Late', missed: 'Missed', madeup: 'Made up' }, clear: 'Clear', notMarked: 'Not marked',
    nowUntil: (time: string) => `Now, until ${time}`,
    inTime: (h: number, m: number) => `in ${[h && `${h} h`, (m || !h) && `${m} min`].filter(Boolean).join(' ')}`,
    nextIn: (name: string, h: number, m: number) => `${name} in ${[h && `${h} h`, (m || !h) && `${m} min`].filter(Boolean).join(' ')}`,
    ofFive: (n: number) => `${n} of 5 prayed`,
    fromYesterday: (name: string) => `${name}, yesterday`,
    yesterdayOpen: (n: number) => `Yesterday: ${n} not marked`,
    restOnTime: 'The rest were on time', restMarked: 'Marked on time', addedToMakeUp: 'Added to the prayers to make up',
    whereTitle: 'Where do you pray?', whereLead: 'To show prayer times. They are calculated on this device. You can already mark prayers below.',
    useLocation: 'Use my location', locating: 'Finding your location…', myLocation: 'My location',
    locationFailed: 'Your location is not available. Allow it in your browser\'s settings, or choose a city.',
    city: 'City', chooseCity: 'Choose a city', noTimes: 'Prayer times can\'t be calculated for this place. Choose another method or city.',
    method: 'Calculation method',
    methods: {
      uzbekistan: 'Uzbekistan', mwl: 'Muslim World League', russia: 'Russia', turkey: 'Turkey (Diyanet)', ummalqura: 'Umm al-Qura, Mecca', dubai: 'Dubai',
      qatar: 'Qatar', egypt: 'Egypt', karachi: 'Karachi', singapore: 'Singapore, Malaysia, Indonesia', moonsighting: 'Moonsighting Committee', isna: 'North America (ISNA)',
    },
    asrSchool: 'Asr by school', asrHanafi: 'Hanafi', asrStandard: 'Standard (Shafi, Maliki, Hanbali)',
    adjust: 'Match your mosque', adjustLead: 'If a time differs from your mosque\'s timetable, move it by a few minutes.',
    earlier: (name: string) => `${name}: one minute earlier`, later: (name: string) => `${name}: one minute later`,
    nothingOwed: 'Nothing to make up', owedLead: 'Prayers you mark as missed are counted here until you make them up.',
    left: (n: number) => `${n.toLocaleString('en-GB')} left`, madeOne: 'I made up one', madeOneOf: (name: string) => `I made up one: ${name}`, madeUp: (name: string) => `${name} made up`,
    before: 'Missed before you used this app', beforeLead: 'Enter how many you still owe, if you want to count them here.',
    onTimeOf: (n: number, total: number) => `${n} of ${total} on time`, nothingMarked: 'Nothing is marked in this month.',
    mostMissed: (name: string) => `${name} is the one you miss most.`,
    inARow: (n: number) => `${n} days in a row with all five on time`,
    lateOrMadeUp: 'Late or made up', byPrayer: 'By prayer',
    owedTotal: (n: number) => `${n.toLocaleString('en-GB')} ${n === 1 ? 'prayer' : 'prayers'} to make up`,
    calc: {
      lead: 'Not sure how many? Choose two dates and see.',
      total: (n: number) => `${n.toLocaleString('en-GB')} ${n === 1 ? 'prayer' : 'prayers'}`,
      days: (n: number) => `${n.toLocaleString('en-GB')} ${n === 1 ? 'day' : 'days, both dates included'}`,
      already: (n: number) => `${n.toLocaleString('en-GB')} more ${n === 1 ? 'is' : 'are'} already marked or added, so ${n === 1 ? 'it is' : 'they are'} not counted again.`,
      which: 'Which ones were missed', share: 'Roughly how many of them', shares: { 100: 'All', 75: '3 in 4', 50: 'Half', 25: '1 in 4' } as Record<number, string>,
      leaveOut: 'Days to leave out', leaveOutHint: 'Days in this time that should not count, for any reason.',
      replace: (n: number) => `Replace the numbers I typed in myself (${n.toLocaleString('en-GB')})`,
      periods: 'Periods you added', change: 'Change this period', madeUp: (n: number) => `${n.toLocaleString('en-GB')} made up from these so far`,
    },
  },

  // Fasting
  fasting: {
    title: 'Fasting', calendar: 'Calendar', prayers: 'Prayers', fasts: 'Fasts',
    ramadan: 'Ramadan', ramadanOf: (year: number) => `Ramadan ${year}`,
    ramadanIn: (n: number) => `Ramadan in ${n} ${n === 1 ? 'day' : 'days'}`, days: (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`, until: (date: string) => `until ${date}`,
    day: (n: number) => `Day ${n}`, ofDays: (n: number) => `of ${n}`, dayOf: (n: number, total: number) => `Day ${n} of ${total} of Ramadan`,
    hours: (from: string, to: string) => `Fast from ${from} to ${to}`,
    todayTitle: 'Are you fasting today?',
    marks: { fasted: 'Fasted', missed: 'Missed', out: 'Left out', makeup: 'Making up a fast', extra: 'Voluntary fast' },
    legend: { fasted: 'Fasted', missed: 'Missed', out: 'Left out', makeup: 'Made up', extra: 'Voluntary' },
    help: 'A missed day is added to the fasts to make up. A day left out is not counted at all.',
    addedToMakeUp: 'Added to the fasts to make up',
    openDays: (n: number) => `${n} earlier ${n === 1 ? 'day is' : 'days are'} not marked`, fillAll: 'I fasted on all of them', filled: 'Marked as fasted',
    dates: 'Dates', changeDates: 'Change the dates', datesLead: 'Calculated in advance. Your country may begin a day earlier or later, so move the first day if it differs.',
    firstDay: 'First day', earlier: 'One day earlier', later: 'One day later', length: 'Length',
    missedInAll: 'Missed in all', fillRest: (n: number) => `Mark the other ${n} as fasted`,
    ramadans: 'Your Ramadans', ramadansLead: 'Open one to correct its dates or its number of missed days.', inRamadan: 'Ramadan', notMarked: 'not marked', missedCount: (n: number) => `${n} missed`,
    owed: (n: number) => `${n} ${n === 1 ? 'fast' : 'fasts'} to make up`, nothingOwed: 'No fasts to make up', countMissed: 'Count missed fasts',
    owedLead: 'Days you mark as missed in Ramadan are counted here until you make them up.',
    madeOne: 'I made up a fast', whichDay: 'Which day did you fast?', yesterday: 'Yesterday', anotherDay: 'Another day', madeUp: 'Fast made up',
    dayInRamadan: 'This day is in Ramadan. Choose a day outside it.', dayTaken: 'This day is already marked.', dayFuture: 'This day has not come yet.',
    calcLead: 'Not sure how many? Choose two dates and see every Ramadan between them.',
    total: (n: number) => `${n} ${n === 1 ? 'fast' : 'fasts'}`, count: (n: number) => `${n} ${n === 1 ? 'Ramadan' : 'Ramadans'}`, none: 'There was no Ramadan between these dates.',
    each: 'The same number for each', eachLead: 'Every day is counted as missed. Lower the numbers for the days you fasted.', alreadyAdded: 'Already added',
    replace: (n: number) => `Replace the number I typed in myself (${n})`,
    before: 'Fasts you still owe from before', beforeLead: 'If you know the number, just enter it.',
  },
  // Books. Time is written by the app as hours and minutes, such as 4:20.
  books: {
    title: 'Books', reading: 'Reading', mine: 'My books', days: 'Days', addBook: 'Add a book',
    /** The big number in the ring, in three lines: "Page", 142, "of 384". */
    ring: { page: 'Page', percent: 'Now', minute: 'Now' }, of: { page: (total: number) => `of ${total}`, percent: () => 'of the book', minute: (time: string) => `of ${time}` },
    at: { page: (n: number) => `Page ${n}`, percent: (n: number) => `${n}%`, minute: (time: string) => time },
    where: { page: (n: number, total: number) => `Page ${n} of ${total}`, percent: (n: number) => `${n}% of the book`, minute: (time: string, total: string) => `${time} of ${total}` },
    amount: { page: (n: number) => `${n.toLocaleString('en-GB')} ${n === 1 ? 'page' : 'pages'}`, percent: (n: number) => `${n}%`, minute: (n: number) => `${n} min` },
    notYet: 'Not read yet today', readToday: 'Read today', readYesterday: 'Read yesterday', readOn: (date: string) => `Last read on ${date}`, notStarted: 'Not started',
    didToday: (amount: string) => `Read today: ${amount}`, didTodayLeft: (amount: string, left: string) => `Read today: ${amount}, ${left} to go`,
    update: 'Update page', updateTime: 'Update', updateOf: (title: string) => `Update ${title}`,
    whereStopped: 'Where you stopped', noteFrom: { page: (n: number) => `Your note at page ${n}`, percent: (n: number) => `Your note at ${n}%`, minute: (time: string) => `Your note at ${time}` },
    alsoReading: 'Also reading', lastSeven: 'Last seven days', daysOfSeven: (n: number) => `You read on ${n} of them.`, upNext: 'Next',
    empty: 'What are you reading now?', emptyLead: 'Add the book and the page you are on. Next time you will see at once where you stopped.', noneNow: 'No book is being read', seeAll: 'See all',
    dayRead: (date: string) => `${date}, read`, dayNot: (date: string) => `${date}, not read`,
    // The sheet that saves the page
    whereStop: 'Where did you stop?', whichBook: 'Book', place: { page: 'Page', percent: 'Percent', minute: 'Time, hours and minutes' },
    lastTime: { page: (n: number) => `Last time: page ${n}`, percent: (n: number) => `Last time: ${n}%`, minute: (time: string) => `Last time: ${time}` },
    gain: (amount: string) => `${amount} today`, back: 'This is before the place saved last time.',
    tooFar: { page: (total: number) => `This book has ${total} pages.`, percent: () => 'A book ends at 100%.', minute: (time: string) => `This book is ${time} long.` },
    oneTap: 'Save in one tap', clear: 'Clear', deleteDigit: 'Delete the last digit',
    save: 'Save', saveAt: { page: (n: number) => `Save page ${n}`, percent: (n: number) => `Save ${n}%`, minute: (time: string) => `Save ${time}` },
    saved: { page: (n: number) => `Saved page ${n}`, percent: (n: number) => `Saved ${n}%`, minute: (time: string) => `Saved ${time}` },
    addPlaceNote: 'Add a note', placeNote: 'What is happening there?',
    // A book
    atPace: 'At your pace, you finish around', target: 'Daily target', setTarget: 'Set a target', started: 'Started', finished: 'Finished', addTotal: 'Add the length',
    notes: 'Notes and quotes', noNotes: 'Keep a thought or a line you like, with its page.', addNote: 'Add a note', editNote: 'Edit the note', noteText: 'Text', isQuote: 'This is a quote from the book', noteSaved: 'Note saved', noteDeleted: 'Note deleted',
    atEnd: 'You are at the end. Did you finish this book?', finish: 'I finished it', finishedDay: 'Finished', asideToast: 'Put aside', finishedToast: 'Marked as finished', putAside: 'Put it aside', aside: 'Put aside', start: 'Start', startOf: (title: string) => `Start ${title}`, startedToast: 'Started',
    goOn: 'Continue', goOnOf: (title: string) => `Continue ${title}`, again: 'Read again', againOf: (title: string) => `Read ${title} again`, notFound: 'This book is not here any more.',
    // Adding and editing
    edit: 'Edit the book', name: 'Title', titleEnough: 'The title is enough. The rest can wait.', countIn: 'Count it in', units: { page: 'Pages', percent: 'Percent', minute: 'Time (audio)' },
    total: 'Number of pages', hours: 'Hours', minutes: 'Minutes', length: 'Length', author: 'Author', already: { page: 'Page you are on now', percent: 'Percent you are at now', minute: 'Minutes you have listened to' },
    targetIn: { page: 'Pages a day', percent: 'Percent a day', minute: 'Minutes a day' }, startReading: 'Start reading', readLater: 'Read it later', added: (title: string) => `Added: ${title}`, removed: 'Book deleted',
    nothingHere: 'No books yet.',
    // Days
    daysRead: (n: number) => `You read on ${n} ${n === 1 ? 'day' : 'days'} this month.`, noDays: 'No days with reading this month.', nothingThatDay: 'Nothing was read on this day.',
    dayLine: { page: (amount: string, n: number) => `${amount}, to page ${n}`, percent: (amount: string, n: number) => `${amount}, to ${n}%`, minute: (amount: string, time: string) => `${amount}, to ${time}` },
    inYear: (year: string) => `In ${year}`, booksFinished: 'Books finished', pagesRead: 'Pages read',
    // The reminder
    remind: {
      title: 'Reading reminder', lead: 'One message a day at the time you choose, only if you have not read that day. It says where you stopped.',
      turnOn: 'Turn on the reading reminder', turnOff: 'Turn off on this device', on: 'The reading reminder is on for this device.', time: 'Time', testTitle: 'The reading reminder works', testBody: 'It will say where you stopped.',
      stopped: { page: (n: number) => `You stopped at page ${n}`, percent: (n: number) => `You stopped at ${n}%`, minute: (time: string) => `You stopped at ${time}` }, next: 'It is next on your list.',
    },
  },
  fantasy: {
    title: 'Fantasy football', week: 'This week', team: 'My team', players: 'Players', fixtures: 'Fixtures', gameweek: (n: number) => `Gameweek ${n}`,
    dec: (n: number) => n.toLocaleString('en-GB', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), price: (tenths: number) => `£${(tenths / 10).toFixed(1)}m`,
    points: (n: number) => `${n} ${n === 1 ? 'point' : 'points'}`,
    deadline: 'Deadline', teamScores: 'Team should score', at: (day: string, time: string) => `${day}, ${time}`,
    left: (d: number, h: number, m: number) => `${d ? `${d} ${d === 1 ? 'day' : 'days'}${h ? ` ${h} h` : ''}` : [h && `${h} h`, (m || !h) && `${m} min`].filter(Boolean).join(' ')} left`,
    home: 'home', away: 'away', noMatch: 'no match', match: (club: string, home: boolean) => `${club} ${home ? 'home' : 'away'}`,
    // The tile
    tileStart: 'What should I change this week?', tileChanges: (n: number) => n ? `${n} ${n === 1 ? 'change' : 'changes'} worth making` : 'Your team is fine as it is', tileDone: 'The season is over',
    // First visit
    start: 'See what to change in your team before each deadline, and why.', whichTeam: 'Which team is yours?', newSeason: 'A new season has begun. FPL gives every team a new number, so add yours again.',
    numberLabel: 'Team number, or the link to your Points page', show: 'Show my team', looking: 'Looking…', whereNumber: 'Where to find it',
    steps: ['Open fantasy.premierleague.com in your browser, not in the FPL app, and sign in.', 'Tap Points.', 'Copy the address at the top and paste it here. Your number is the part after "entry".'],
    noPassword: 'We never ask for your FPL password. Anyone can see a team by its number, and nobody can change it that way.',
    signInFirst: 'FPL\'s data comes through the server. Sign in first.', noServer: 'This copy of the app has no server, so it can\'t reach FPL. Use the app at your own server\'s address.',
    loading: 'Loading players and past gameweeks. The first time takes a little longer.', retry: 'Try again', updated: (time: string) => `Saved copy: ${time}`, over: 'The season is over. See you in August.',
    early: 'It is early in the season, so there is little to go by. Treat this advice with care.',
    // This week
    worth: 'Worth doing', worthLead: (free: number) => `You have ${free} free ${free === 1 ? 'transfer' : 'transfers'}. Make the changes in the FPL app, then tick them here.`,
    nothing: 'Keep your team', nothingLead: (free: number, max: number): string => free < max ? 'No change is worth a transfer now. Save it for next week.' : 'No change is worth a transfer now.',
    close: 'Close calls', closeLead: 'Little between them. Go with your own feeling.', fine: 'Good as it is', made: 'Done', madeLead: 'Untick it if it did not happen.',
    move: (out: string, into: string) => `Sell ${out}, buy ${into}`, keepCaptain: (name: string) => `Keep ${name} as captain`, newCaptain: (name: string) => `Make ${name} your captain`, swap: (into: string, out: string) => `Start ${into}, bench ${out}`, useChip: (chip: string) => `Play ${chip}`,
    gainNow: (n: string) => `${n} points this gameweek`, gainLater: (n: string) => `${n} over five`, gainChip: (n: string) => `about ${n} points`, costs: 'costs 4 points',
    captainWhy: (points: string, next?: string, other?: string) => `${points} points expected.${next ? ` ${next}: ${other}.` : ''}`, swapWhy: (a: string, b: string) => `${a} points expected against ${b}.`, chipWhy: 'It ends at this deadline. Only one chip can be played in a gameweek.',
    isDone: (what: string) => `Done: ${what}`, undone: 'Taken back', teamNow: (n: number) => `Done. Your team should now score ${n} points`,
    still: 'Is this still your team?', stillLead: (date: string) => `FPL shows your team as it was at the last deadline, ${date}. If you have made other transfers since, add them here.`, addMove: 'Add a transfer', openFpl: 'Open FPL',
    howGood: 'How good is this advice?',
    // Reasons
    why: {
      injured: (n: string, chance: number) => chance ? `${n} is a doubt, with a ${chance}% chance of playing.` : `${n} is injured.`, suspended: (n: string) => `${n} is suspended.`, gone: (n: string) => `${n} has left the league.`,
      noMatch: (n: string) => `${n} has no match this gameweek.`, twoMatches: (n: string) => `${n} plays twice this gameweek.`, pens: (n: string) => `${n} takes the penalties.`, fixtures: (n: string) => `${n} has some of the easiest matches in the next five gameweeks.`,
      soon: () => 'This gameweek it makes little difference. The gain comes later.', starts: (n: string, a: number, b: number) => a === b ? `${n} started all of the last ${b} matches.` : `${n} started ${a} of the last ${b} matches.`,
      bench: (n: string, a: number, b: number) => `${n} started only ${a} of the last ${b} matches.`, points: (n: string, a: string, more: string) => `In five gameweeks, ${n} should get ${a} points, ${more} more.`,
      cheaper: (n: string, by: string) => `${n} is ${by} cheaper.`, dearer: (n: string, by: string) => `${n} costs ${by} more.`, popular: (n: string, percent: number) => `${percent}% of teams have ${n}. If he scores, most others gain on you.`,
      back: (n: string, date?: string) => date ? `${n} could be back on ${date}.` : `${n} could be back soon.`, hit: () => 'You have no free transfer left, so this costs 4 points. They are already counted.', luck: () => 'Points vary a lot from week to week. This can go wrong.',
    },
    sure: (n: number): string => n <= 5 ? 'With a gap this small, we were right only about as often as not.' : `With a gap like this, we were right ${n} times out of 10.`,
    sell: 'Sell', buy: 'Buy', starting: 'Start', benching: 'Bench', sideBySide: 'Side by side', bankAfter: 'In the bank after this', others: 'Other good choices', othersIn: (points: string) => `${points} points expected in 5 gameweeks`,
    madeMove: 'I made this transfer', madeSwap: 'I changed this', madeCaptain: (name: string) => `${name} is my captain`, madeChip: (chip: string) => `I played ${chip}`, takeBack: 'It did not happen',
    compare: { now: 'Points expected this gameweek', five: 'Next 5 gameweeks', starts: 'Started, of the last 5', threat: 'Goals and assists expected per match', last: 'Points, last 5', price: 'Price', next: 'Next 3' },
    captain: 'Captain', captainLead: 'A captain\'s points count twice.', captainNow: 'Your captain now', choose: 'Choose',
    chips: { wildcard: 'Wildcard', freehit: 'Free Hit', bboost: 'Bench Boost', '3xc': 'Triple Captain' }, chipLead: { bboost: 'Your four bench players score too.', '3xc': 'Your captain counts three times instead of twice.' }, chipElse: (chip: string, n: string) => `${chip} would bring about ${n}.`, chipLast: 'These chips end at this deadline. What is not played is lost.',
    // My team
    bench: 'Bench, in order', ringKey: 'The ring fills with the points expected this gameweek. Tap a player to see why.', watch: 'To watch', allFine: 'Nobody is injured, suspended or on the bench of his club.', money: 'Money and chips', bank: 'In the bank', value: 'Team if sold today', freeTransfers: 'Free transfers', fewer: 'One fewer', more: 'One more',
    halfRise: 'FPL pays you only half of a player\'s price rise. This is counted in. If the number of free transfers is wrong, correct it here.', chipsLeft: 'Chips left', untilGw: (n: number) => `until gameweek ${n}`, noChips: 'None', otherTeam: 'Use another team', man: (name: string, points: string, match: string) => `${name}, ${points} points expected, ${match}`, captainMark: 'C', viceMark: 'V',
    // Players
    search: 'Player\'s name', all: 'All', positions: ['GK', 'DEF', 'MID', 'FWD'], positionNames: ['Goalkeeper', 'Defender', 'Midfielder', 'Forward'], tickTwo: 'Tick two players to compare them.', player: 'Player', inFive: 'Points expected, 5 gameweeks', yours: 'in your team', nobody: 'No player with this name.', more40: 'Only the best 40 are shown. Search for others by name.',
    tickMore: (name: string) => `${name}: tick one more`, compareTwo: (a: string, b: string) => `Compare ${a} and ${b}`, compareTitle: 'Compare', compareOne: (name: string) => `Compare ${name}`, compareWith: 'Compare with another player',
    expected: 'Points expected', from: (n: string) => `Where the ${n} points come from`, parts: { play: 'For playing', goals: 'Goals and assists', clean: 'Clean sheet, less goals let in', extra: 'Bonus, defending and saves' }, lastFive: 'Last 5 matches', minutes: (n: number) => `${n} min`, seasonLine: (goals: number, assists: number, percent: number) => `This season: goals ${goals}, assists ${assists}. ${percent}% of teams have him.`, newsFrom: 'FPL writes:',
    // Fixtures
    forAttack: 'For attackers', forDefence: 'For defenders', attackLead: 'Clubs that should score most are at the top.', defenceLead: 'Clubs that should concede least are at the top.', outlined: 'Your players\' clubs are outlined.', levels: ['Very easy', 'Easy', 'Even', 'Hard', 'Very hard'], weekShort: 'Week',
    // The record
    recordLead: (from: number, to: number) => `The same advice for gameweeks ${from} to ${to}, using only match data from before each deadline. Injuries known at the time are not in it.`, tooEarly: 'There are not enough gameweeks yet to check the advice. Come back after gameweek 9.', perPlayer: 'Points per player, each gameweek', best30: 'Our 30 best players', form30: 'The 30 in best form', regular: 'An average regular starter',
    howOften: 'How often was it right?', howOftenLead: 'When we said one player would score more than another, and they did not finish level:', gaps: ['Close call', 'Slightly better', 'Better', 'Clearly better'], gapSizes: ['less than 0.8 points between them', '0.8 to 1.5 points', '1.5 to 2.5 points', 'more than 2.5 points'], ofTen: (n: number) => `${n} of 10`,
    captains: 'Captains', captainsLead: (ours: string, name: string, his: string) => `Our captain averaged ${ours} points. ${name} every week: ${his}.`, captainsNo: 'So for the captain, this helps very little.', gw: (n: number) => `GW ${n}`,
    yourOwn: 'Your own decisions', yourOwnLead: 'After each gameweek you see here what we advised, what you did, and the points each change brought.', did: 'You did this', didNot: 'You did not do this', brought: (n: string) => `${n} points`,
    // Adding a transfer
    whoSold: 'Who did you sell?', whoBought: 'Who did you buy?', addThis: 'Add transfer', moveAdded: 'Transfer added',
    remind: {
      title: 'Deadline reminders', lead: 'A message before each deadline, so you don\'t miss it.', evening: 'The evening before, at 20:00', hours: '2 hours before', on: 'Deadline reminders are on for this device.', turnOn: 'Turn on deadline reminders', turnOff: 'Turn off on this device',
      soon: (n: number) => `Gameweek ${n}: deadline`, tomorrow: (time: string) => `Tomorrow at ${time}. Check what to change in your team.`, today: (time: string) => `In 2 hours, at ${time}. Is your team ready?`, testTitle: 'Deadline reminders work', testBody: 'You will hear about each deadline like this.',
    },
  },
  // Calculating what was missed between two dates, for prayers and fasts
  calc: {
    title: 'Calculate by dates', lead: 'Choose the first and the last day. Both count.', from: 'From', to: 'To',
    problems: { order: 'The first date is after the last one.', future: 'Choose dates up to yesterday. Today is not over yet.', old: 'Choose dates from 1920 on.' },
    add: 'Add to make up', added: 'Added to make up', save: 'Save', saved: 'Saved',
  },
  cities: {
    tashkent: 'Tashkent', samarkand: 'Samarkand', bukhara: 'Bukhara', andijan: 'Andijan', namangan: 'Namangan', fergana: 'Fergana', kokand: 'Kokand',
    jizzakh: 'Jizzakh', gulistan: 'Gulistan', navoi: 'Navoi', karshi: 'Karshi', termez: 'Termez', urgench: 'Urgench', nukus: 'Nukus',
    mecca: 'Mecca', medina: 'Medina', almaty: 'Almaty', astana: 'Astana', bishkek: 'Bishkek', dushanbe: 'Dushanbe', ashgabat: 'Ashgabat',
    moscow: 'Moscow', petersburg: 'Saint Petersburg', kazan: 'Kazan', istanbul: 'Istanbul', dubai: 'Dubai', doha: 'Doha', cairo: 'Cairo',
    karachi: 'Karachi', delhi: 'Delhi', kualalumpur: 'Kuala Lumpur', jakarta: 'Jakarta', seoul: 'Seoul', london: 'London', berlin: 'Berlin', paris: 'Paris', newyork: 'New York',
  } as Record<string, string>,

  account: {
    title: 'Account', signIn: 'Sign in', of: (name: string) => `Account: ${name}`,
    lead: 'See your plans, prayers, fasts and books on all your devices.', name: 'Name', password: 'Password', busy: 'One moment…', show: 'Show password',
    adds: 'What is on this device will be added to your account.',
    noAccount: 'No account? Ask the person who set up this app for an invitation link. You can also use the app without an account, on this device only.',
    forgot: 'Forgot your password? They can send you a link to set a new one.',
    keyTitle: 'First time, with the server key', keyLead: 'For the person who runs the server: connect once with its SYNC_KEY, then choose a name and password.',
    signedInAs: (name: string) => `Signed in as ${name}`,
    chooseTitle: 'Choose a name and password', chooseLead: 'You are connected with the server key. Choose a name and password to sign in on your other devices and to invite your family.',
    atLeast: (n: number) => `At least ${n} characters.`, save: 'Save',
    changePassword: 'Change password', current: 'Current password', newPassword: 'New password', changed: 'Password changed. Other devices have to sign in again.',
    signOut: 'Sign out', signOutTitle: 'Sign out on this device?', signOutText: 'Your data stays in your account and is removed from this device.', signOutNow: 'Sign out now',
    unsaved: (n: number) => n === 1 ? '1 change is not in your account yet and would be lost. Connect to the internet and try again.' : `${n} changes are not in your account yet and would be lost. Connect to the internet and try again.`,
    unreachable: 'The server can\'t be reached. Try again when you are connected.', signOutAnyway: 'Sign out and lose it', signOutOffline: 'Sign out anyway',
    family: 'Family', familyLead: 'Each person has their own account. In the app, nobody sees another person\'s data.', nobody: 'Nobody else yet.',
    invite: 'Invite someone', inviteTitle: 'Invitation link', inviteLead: 'Send this link to one person. It works once, within 7 days.',
    resetLink: 'New password link', resetLinkFor: (name: string) => `New password link for ${name}`, resetLead: (name: string) => `With this link ${name} sets a new password. It works once, within 7 days.`,
    share: 'Share', copy: 'Copy link', copied: 'Link copied', link: 'Link',
    removeTitle: (name: string) => `Remove ${name}?`, removeText: 'Their account and all their data on the server will be deleted. This can\'t be undone.',
    joinTitle: 'You are invited', joinLead: 'Choose a name and password for your own plans, prayers and fasts. You will need them to sign in on other devices.', join: 'Create account',
    resetTitle: (name: string) => `New password for ${name}`, setPassword: 'Set password',
    installTitle: 'Put it on your Home Screen', install: 'In Safari, tap Share, then Add to Home Screen. Open the app from there and sign in once more with the same name and password: an installed app keeps its own copy of your data.',
  },

  // The scene
  greet: { dawn: 'Good morning', day: 'Good afternoon', dusk: 'Good evening', night: 'Good evening' },
  greetName: (greeting: string, name: string) => `${greeting}, ${name}`,
  sky: { title: 'Sky', lead: 'The background and the colours. Automatic follows the time of day where you pray, and the night when your device is in dark mode.', auto: 'Automatic', dawn: 'Dawn', day: 'Day', dusk: 'Sunset', night: 'Night' },

  errors: {
    noTeam: 'FPL has no team with this number. Check it and try again.', noTeamNumber: 'There is no team number in this. Paste the link to your Points page, or type the number.', teamTooNew: 'This team has not had a deadline yet, so FPL does not show its players. Come back after its first deadline.',
    fplClosed: 'FPL can\'t be reached. It is often closed for up to an hour while it updates.',
    offline: 'No connection. Changes are saved here and will sync later.',
    wrongLogin: 'Wrong name or password.',
    wrongCurrent: 'The current password is not right.',
    tooMany: (minutes: number) => `Too many attempts. Try again in ${minutes} min.`,
    nameTaken: 'This name is taken. Choose another one.',
    badInvite: 'This invitation was already used or is too old. Ask for a new link.',
    signedOut: 'You are signed out. Sign in again to sync. Your data is still on this device.',
    otherPerson: 'This device still holds another person\'s data. They have to sign out here first.',
    wrongKey: 'The server refused this sync key. Check it and connect again.',
    noKey: 'The server has no SYNC_KEY yet. Set one, then connect again.',
    server: (status: number) => `The server did not answer properly (${status}). Changes are saved here.`,
    notBackup: 'This file is not a Secretary backup. Choose a file named secretary-….json.',
    damaged: 'This backup is damaged. Nothing was changed. Try an older one.',
  },
}
export type Texts = typeof en
