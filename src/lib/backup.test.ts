import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { noteEdit, noteSaved, reminderDue, remindLater } from './backup';

const MIN = 60_000, DAY = 24 * 60 * MIN;
const edit = (n: number) => { for (let i = 0; i < n; i++) noteEdit(); };

describe('reminder to save a file', () => {
  let data: Record<string, string>;
  beforeEach(() => {
    data = {};
    vi.stubGlobal('localStorage', { getItem: (k: string) => data[k] ?? null, setItem: (k: string, v: string) => { data[k] = v; } });
    vi.useFakeTimers({ now: new Date('2026-12-24T10:00:00Z') });
  });
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

  it('comes after 25 changes and 10 minutes, not before', () => {
    expect(reminderDue()).toBe(false);
    edit(25);
    expect(reminderDue()).toBe(false);
    vi.advanceTimersByTime(10 * MIN);
    expect(reminderDue()).toBe(true);
  });
  it('does not come for a few changes, however old', () => {
    edit(24);
    vi.advanceTimersByTime(30 * DAY);
    expect(reminderDue()).toBe(false);
  });
  it('starts again after saving a file', () => {
    edit(30); vi.advanceTimersByTime(20 * MIN); noteSaved();
    expect(reminderDue()).toBe(false);
    edit(25);
    expect(reminderDue()).toBe(false);
    vi.advanceTimersByTime(10 * MIN);
    expect(reminderDue()).toBe(true);
  });
  it('waits three days after "Not now"', () => {
    edit(30); vi.advanceTimersByTime(20 * MIN); remindLater();
    vi.advanceTimersByTime(3 * DAY - MIN);
    expect(reminderDue()).toBe(false);
    vi.advanceTimersByTime(MIN);
    expect(reminderDue()).toBe(true);
  });
  it('survives damaged stored values', () => {
    for (const v of ['{', 'null', '{"edits":"99","since":null}']) { data['openplan.backup'] = v; expect(reminderDue()).toBe(false); }
  });
});
