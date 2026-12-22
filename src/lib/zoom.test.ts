// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { fitZoom } from './zoom';

describe('fitZoom', () => {
  it('picks the most detailed level that fits the width', () => {
    expect(fitZoom(10, 1000)).toBe('day');       // 300 px
    expect(fitZoom(60, 1000)).toBe('week');      // 720 px (1800 px by day)
    expect(fitZoom(200, 1000)).toBe('month');    // 800 px (2400 px by week)
    expect(fitZoom(500, 1000)).toBe('quarter');  // 700 px (2000 px by month)
  });

  it('counts the free space on both sides', () => {
    expect(fitZoom(32, 1000)).toBe('day');       // 960 + 40
    expect(fitZoom(32, 999)).toBe('week');
  });

  it('uses the widest level when nothing fits', () => {
    expect(fitZoom(5000, 1000)).toBe('quarter');
  });
});
