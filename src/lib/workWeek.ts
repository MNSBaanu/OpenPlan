import OP from '../core';

const U = OP.util;

/** Working days as sorted, unique numbers, so the same week written in another order compares equal. */
export function normaliseWorkDays(days: number[]): number[] {
  return [...new Set(days)].sort((a, b) => a - b);
}

/**
 * The note under a person on the Resource Sheet when their working days differ from the project's,
 * listed in day order. Null when they work the project's week.
 */
export function workDaysNote(resourceDays: number[], projectDays: number[]): string | null {
  const days = normaliseWorkDays(resourceDays);
  if (days.join() === normaliseWorkDays(projectDays).join()) return null;
  return days.map(d => U.DAYS[d]).join(' ');
}
