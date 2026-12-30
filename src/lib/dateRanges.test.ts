import { describe, expect, it } from 'vitest';
import { parseDateRanges } from './dateRanges';

describe('parseDateRanges', () => {
  it('keeps a single date', () => {
    const bad: string[] = [];
    expect(parseDateRanges('2026-12-24', bad)).toEqual(['2026-12-24']);
    expect(bad).toEqual([]);
  });

  it('expands an inclusive range over New Year', () => {
    const bad: string[] = [];
    expect(parseDateRanges('2026-12-30..2027-01-02', bad)).toEqual([
      '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02'
    ]);
    expect(bad).toEqual([]);
  });

  it('accepts a one-day range', () => {
    const bad: string[] = [];
    expect(parseDateRanges('2026-12-24..2026-12-24', bad)).toEqual(['2026-12-24']);
    expect(bad).toEqual([]);
  });

  it('accepts a range of exactly 366 days', () => {
    const bad: string[] = [];
    const days = parseDateRanges('2026-01-01..2027-01-01', bad);
    expect(bad).toEqual([]);
    expect(days).toHaveLength(366);
    expect(days[0]).toBe('2026-01-01');
    expect(days[days.length - 1]).toBe('2027-01-01');
  });

  it('rejects a range of 367 days', () => {
    const bad: string[] = [];
    expect(parseDateRanges('2026-01-01..2027-01-02', bad)).toEqual([]);
    expect(bad).toEqual(['2026-01-01..2027-01-02']);
  });

  it('rejects a range with a date that does not exist', () => {
    const bad: string[] = [];
    expect(parseDateRanges('2026-02-28..2026-02-30', bad)).toEqual([]);
    expect(bad).toEqual(['2026-02-28..2026-02-30']);
    expect(parseDateRanges('2026-02-30', bad)).toEqual([]);
    expect(bad).toEqual(['2026-02-28..2026-02-30', '2026-02-30']);
  });

  it('rejects a range that ends before it starts', () => {
    const bad: string[] = [];
    expect(parseDateRanges('2027-01-02..2026-12-24', bad)).toEqual([]);
    expect(bad).toEqual(['2027-01-02..2026-12-24']);
  });

  it('rejects malformed ranges and keeps the original token', () => {
    const bad: string[] = [];
    expect(parseDateRanges('2026-12-24.. ..2027-01-01 abc..def', bad)).toEqual([]);
    expect(bad).toEqual(['2026-12-24..', '..2027-01-01', 'abc..def']);
  });

  it('allows spaces around the two dots', () => {
    const bad: string[] = [];
    expect(parseDateRanges('2026-12-24 .. 2027-01-02', bad)).toEqual([
      '2026-12-24', '2026-12-25', '2026-12-26', '2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30',
      '2026-12-31', '2027-01-01', '2027-01-02'
    ]);
    expect(bad).toEqual([]);
    expect(parseDateRanges('2026-12-30 . . 2027-01-02', bad)).toEqual(['2026-12-30', '2027-01-02']);
    expect(bad).toEqual(['.', '.']);
  });

  it('reports the original text of a bad token with spaces around the dots', () => {
    const bad: string[] = [];
    expect(parseDateRanges('2027-01-02 .. 2026-12-24', bad)).toEqual([]);
    expect(bad).toEqual(['2027-01-02 .. 2026-12-24']);
  });

  it('removes duplicates across single dates and ranges and sorts the list', () => {
    const bad: string[] = [];
    expect(parseDateRanges('2027-01-02, 2026-12-31\n2026-12-31..2027-01-02 2026-12-31', bad)).toEqual([
      '2026-12-31', '2027-01-01', '2027-01-02'
    ]);
    expect(bad).toEqual([]);
  });

  it('keeps good input when other tokens are bad, and returns an empty list for empty input', () => {
    const bad: string[] = [];
    expect(parseDateRanges('2026-12-24 nope 2027-01-01..2027-01-02', bad)).toEqual([
      '2026-12-24', '2027-01-01', '2027-01-02'
    ]);
    expect(bad).toEqual(['nope']);
    expect(parseDateRanges('', bad)).toEqual([]);
    expect(parseDateRanges(null, bad)).toEqual([]);
    expect(parseDateRanges('  ,\n ', bad)).toEqual([]);
    expect(bad).toEqual(['nope']);
  });

  it('rejects single dates and range endpoints with trailing characters or hyphenated ranges', () => {
    const bad: string[] = [];
    expect(
      parseDateRanges('2026-12-24-2026-12-26 2026-12-28to2026-12-30 2026-11-02x 2026-12-24..2026-12-26x', bad)
    ).toEqual([]);
    expect(bad).toEqual([
      '2026-12-24-2026-12-26',
      '2026-12-28to2026-12-30',
      '2026-11-02x',
      '2026-12-24..2026-12-26x'
    ]);
  });
});
