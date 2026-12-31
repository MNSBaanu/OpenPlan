import OP from '../core';

const LINE = /^\s*(\d{4}-\d{2}-\d{2})[\s,;]+(\d+(?:\.\d+)?)\s*$/;

/**
 * Rate changes typed in the details of a person, one "YYYY-MM-DD rate" per line, sorted by date.
 * A line that does not look like that, or whose date does not exist, is skipped and its text is
 * pushed to `bad`. Empty lines are ignored.
 */
export function parseRateChanges(text: FormDataEntryValue | null | undefined, bad: string[] = []): { from: string; rate: number }[] {
  const out: { from: string; rate: number }[] = [];
  for (const line of String(text || '').split('\n')) {
    const m = LINE.exec(line);
    if (m && OP.util.parseDate(m[1]) != null) out.push({ from: m[1], rate: +m[2] });
    else if (line.trim()) bad.push(line.trim());
  }
  return out.sort((a, b) => (a.from < b.from ? -1 : 1));
}
