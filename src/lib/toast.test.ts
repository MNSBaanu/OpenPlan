import { describe, expect, it } from 'vitest';
import { toastMs } from './toast';

describe('toastMs', () => {
  it('keeps short messages at the existing base durations', () => {
    expect(toastMs('CSV downloaded')).toBe(2600);
    expect(toastMs('CSV downloaded', false)).toBe(2600);
    expect(toastMs('Import failed', true)).toBe(4200);
  });

  it('adds reading time for longer messages at 60 ms per extra character', () => {
    const text = 'x'.repeat(100);
    expect(toastMs(text, false)).toBe(2600 + 60 * 60);
    expect(toastMs(text, true)).toBe(4200 + 60 * 60);
  });

  it('caps the duration at 12 seconds', () => {
    const veryLong = 'x'.repeat(400);
    expect(toastMs(veryLong, false)).toBe(12000);
    expect(toastMs(veryLong, true)).toBe(12000);
  });
});
