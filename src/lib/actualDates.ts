/** Message when an actual finish is before the actual start, or '' when the pair is fine. Empty dates are always allowed. ISO dates (YYYY-MM-DD) compare as text. */
export function actualDatesError(start: string, finish: string): string {
  if (start && finish && finish < start) return "The actual finish can't be before the actual start.";
  return '';
}
