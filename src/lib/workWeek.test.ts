import { describe, expect, it } from 'vitest';
import { workDaysNote } from './workWeek';

const sunToThu = [0, 1, 2, 3, 4], monToFri = [1, 2, 3, 4, 5];

describe('workDaysNote', () => {
  it('shows no note for someone working the Sunday to Thursday project week', () => {
    expect(workDaysNote(sunToThu, sunToThu)).toBeNull();
  });

  it('notes the Monday to Friday person in a Sunday to Thursday project', () => {
    expect(workDaysNote(monToFri, sunToThu)).toBe('Mon Tue Wed Thu Fri');
    expect(workDaysNote(sunToThu, monToFri)).toBe('Sun Mon Tue Wed Thu');
  });

  it('keeps the Monday to Friday project as it was', () => {
    expect(workDaysNote(monToFri, monToFri)).toBeNull();
    expect(workDaysNote([1, 2, 3, 4], monToFri)).toBe('Mon Tue Wed Thu');
    expect(workDaysNote(sunToThu, monToFri)).toBe('Sun Mon Tue Wed Thu');
  });

  it('treats the same days in another order or repeated as the same week', () => {
    expect(workDaysNote([4, 0, 2, 1, 3], sunToThu)).toBeNull();
    expect(workDaysNote([4, 3, 2, 1, 0, 0], sunToThu)).toBeNull();
    expect(workDaysNote([5, 4, 3, 2, 1], sunToThu)).toBe('Mon Tue Wed Thu Fri');
  });
});
