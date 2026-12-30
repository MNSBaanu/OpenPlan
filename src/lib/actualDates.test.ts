import { describe, expect, it } from 'vitest';
import { actualDatesError } from './actualDates';

describe('actualDatesError', () => {
  it('rejects an actual finish before the actual start', () => {
    expect(actualDatesError('2026-12-20', '2026-12-01')).toBe("The actual finish can't be before the actual start.");
  });
  it('allows the same day, an earlier finish-less task, and empty dates', () => {
    expect(actualDatesError('2026-12-01', '2026-12-01')).toBe('');
    expect(actualDatesError('2026-12-20', '2026-12-21')).toBe('');
    expect(actualDatesError('', '2026-12-01')).toBe('');
    expect(actualDatesError('2026-12-01', '')).toBe('');
  });
});
