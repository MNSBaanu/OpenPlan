import { describe, expect, it } from 'vitest';
import { parseRateChanges } from './rateChanges';

describe('parseRateChanges', () => {
  it('keeps the good lines, sorted by date', () => {
    const bad: string[] = [];
    expect(parseRateChanges('2026-06-01 50.5\r\n2026-03-01, 45\n\n', bad)).toEqual([
      { from: '2026-03-01', rate: 45 }, { from: '2026-06-01', rate: 50.5 }
    ]);
    expect(bad).toEqual([]);
  });

  it('names dates that do not exist and keeps the rest', () => {
    const bad: string[] = [];
    expect(parseRateChanges('2026-02-31 45\n2026-03-01 45\n2026-13-01 50\n2027-02-29 60', bad)).toEqual([{ from: '2026-03-01', rate: 45 }]);
    expect(bad).toEqual(['2026-02-31 45', '2026-13-01 50', '2027-02-29 60']);
  });

  it('accepts February 29 in a leap year', () => {
    const bad: string[] = [];
    expect(parseRateChanges('2028-02-29 45', bad)).toEqual([{ from: '2028-02-29', rate: 45 }]);
    expect(bad).toEqual([]);
  });

  it('names lines that are not a date and a rate', () => {
    const bad: string[] = [];
    expect(parseRateChanges('45\n2026-03-01\n2026-03-01 -5', bad)).toEqual([]);
    expect(bad).toEqual(['45', '2026-03-01', '2026-03-01 -5']);
    expect(parseRateChanges(null)).toEqual([]);
  });
});
