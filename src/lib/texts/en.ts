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
  syncNow: 'Sync now', disconnect: 'Disconnect this device',
  connectLead: 'Your plans are only on this device. Enter the sync key you set on your server to share them between devices.',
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

  errors: {
    offline: 'No connection. Changes are saved here and will sync later.',
    wrongKey: 'The server refused this sync key. Check it and connect again.',
    noKey: 'The server has no SYNC_KEY yet. Set one, then connect again.',
    server: (status: number) => `The server did not answer properly (${status}). Changes are saved here.`,
    notBackup: 'This file is not a Secretary backup. Choose a file named secretary-….json.',
    damaged: 'This backup is damaged. Nothing was changed. Try an older one.',
  },
}
export type Texts = typeof en
