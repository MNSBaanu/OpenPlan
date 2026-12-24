import { useSyncExternalStore } from 'react';

// Plans are saved in the browser, so deleting browser data deletes them. Two things make that less likely to hurt:
// the browser is asked to keep the data, and after some work without a saved file a small reminder offers to save one.
const KEY = 'openplan.backup';
const MIN_EDITS = 25, MIN_WORK_MS = 10 * 60_000, AGAIN_MS = 3 * 24 * 3600_000;

/** edits: changes since the plan was last saved to a file or opened; since: time of the first; reminded: last "Not now". */
interface Backup { edits: number; since: number; reminded: number }

function read(): Backup {
  const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { edits: n(v.edits), since: n(v.since), reminded: n(v.reminded) };
  } catch { return { edits: 0, since: 0, reminded: 0 }; }
}

const listeners = new Set<() => void>();
function write(b: Backup) {
  try { localStorage.setItem(KEY, JSON.stringify(b)); } catch { /* storage unavailable */ }
  listeners.forEach(f => f());
}

export function reminderDue(now = Date.now()): boolean {
  const b = read();
  return b.edits >= MIN_EDITS && now - b.since >= MIN_WORK_MS && now - b.reminded >= AGAIN_MS;
}

let asked = false;
// Chrome, Edge and Safari decide this by themselves. Firefox would interrupt with a question, so it is not asked there.
function keepStorage() {
  if (asked) return;
  asked = true;
  if (/firefox/i.test(navigator.userAgent)) return;
  navigator.storage?.persisted?.().then(kept => kept || navigator.storage.persist()).catch(() => { /* only a wish */ });
}

/** The plan was changed. */
export function noteEdit() {
  const b = read();
  write({ ...b, edits: b.edits + 1, since: b.edits ? b.since : Date.now() });
  keepStorage();
}
/** The plan is in a file now, or another plan was opened. */
export function noteSaved() { write({ ...read(), edits: 0, since: 0 }); }
/** "Not now": ask again in a few days. */
export function remindLater() { write({ ...read(), reminded: Date.now() }); }

const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const useReminderDue = () => useSyncExternalStore(subscribe, () => reminderDue());
