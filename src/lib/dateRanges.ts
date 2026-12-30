import OP from '../core';

const U = OP.util;

/** Longest accepted range, counting both ends: 2026-01-01..2027-01-01 is 366 days. */
export const MAX_RANGE_DAYS = 366;

// A token is a date or a range. Spaces around ".." belong to the range token, so the
// token's original text can be reported back when the range is invalid.
const TOKEN = /[^\s,.]+(?:\s*\.\.\s*[^\s,.]+)|[^\s,]+/g;
const STRICT_ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function parseStrictDate(token: string): number | null {
  return STRICT_ISO_DATE.test(token) ? U.parseDate(token) : null;
}

/**
 * Dates typed in a Holidays or Vacations box, as a sorted list of unique YYYY-MM-DD strings.
 * Accepts single dates (2026-12-24) and inclusive ranges (2026-12-24..2027-01-02), separated
 * by spaces, commas or newlines. Every day of a range is saved as its own date, as before.
 * A date that does not exist, a range that ends before it starts, or a range longer than
 * 366 days is skipped and its original text is pushed to `bad`.
 */
export function parseDateRanges(text: FormDataEntryValue | string | null | undefined, bad: string[] = []): string[] {
  const out = new Set<string>();
  for (const token of String(text || '').match(TOKEN) || []) {
    if (token.includes('..')) {
      const parts = token.split(/\s*\.\.\s*/);
      const start = parts.length === 2 && parts[0] && parts[1] ? parseStrictDate(parts[0]) : null;
      const end = start == null ? null : parseStrictDate(parts[1]);
      if (start == null || end == null || end < start || end - start + 1 > MAX_RANGE_DAYS) {
        bad.push(token);
        continue;
      }
      for (let d = start; d <= end; d++) out.add(U.iso(d));
    } else {
      if (parseStrictDate(token) == null) {
        bad.push(token);
        continue;
      }
      out.add(token);
    }
  }
  return [...out].sort();
}
