import { describe, expect, it } from 'vitest';
import { count } from './count';

describe('count', () => {
  it('uses the singular for exactly one', () => {
    expect(count(1, 'task')).toBe('1 task');
    expect(count(1, 'day')).toBe('1 day');
  });

  it('uses the plural for zero and for more than one', () => {
    expect(count(0, 'task')).toBe('0 tasks');
    expect(count(3, 'task')).toBe('3 tasks');
    expect(count(2, 'time')).toBe('2 times');
  });

  it('keeps fractions plural', () => {
    expect(count(0.5, 'day', '0.5')).toBe('0.5 days');
    expect(count(2.5, 'working day', '2.5')).toBe('2.5 working days');
  });

  it('uses the singular when the shown text is 1, even if the number is not', () => {
    expect(count(1.02, 'day', '1')).toBe('1 day');
    expect(count(0.96, 'working day', '1')).toBe('1 working day');
  });
});
