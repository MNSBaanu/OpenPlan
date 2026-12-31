// "1 task", "3 tasks", "1 day", "2.5 days". The singular is chosen from the text shown,
// so a number that displays as 1 (such as 1.02 shown by U.num as "1") also gets "1 day".
// `shown` lets callers pass an already formatted number, such as U.num(duration).
export function count(n: number, word: string, shown: string = String(n)): string {
  return shown + ' ' + (shown === '1' ? word : word + 's');
}
