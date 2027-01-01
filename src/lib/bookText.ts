import type { Unit } from './books'

/** 260 minutes is 4:20. */
export const clock = (minutes: number) => `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`
/** A phrase with one or two places in a book, such as "Page 142 of 384". */
export function say(f: { page(...n: number[]): string; percent(...n: number[]): string; minute(...time: string[]): string }, unit: Unit, ...n: number[]): string {
  return unit === 'minute' ? f.minute(...n.map(clock)) : f[unit](...n)
}
