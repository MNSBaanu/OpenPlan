import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import { toastMs } from '../lib/toast';
import { useStore } from '../store';

// An open dialog covers the rest of the page, and everything outside it is switched off for screen readers. So a
// dialog has its own place for messages, and they are shown there while it is open.
let place: HTMLElement | null = null;
const listeners = new Set<() => void>();
export const toastPlace = (el: HTMLElement | null) => { place = el; listeners.forEach(f => f()); };
const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };

export function Toast() {
  const inDialog = useSyncExternalStore(subscribe, () => place);
  const msg = useStore(s => s.toastMsg);
  const setUI = useStore(s => s.setUI);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remaining = useRef(0);   // ms left on the current message
  const startedAt = useRef(0);   // when the running timer was last started
  const over = useRef(false);    // the mouse is over the message

  const stop = useCallback(() => {
    if (timer.current !== null) { clearTimeout(timer.current); timer.current = null; }
  }, []);

  // Runs the timer for ms from now; remaining stays as it is so a paused message can pick it up again.
  const run = useCallback((ms: number) => {
    stop();
    startedAt.current = Date.now();
    timer.current = setTimeout(() => {
      timer.current = null;
      remaining.current = 0;
      setUI({ toastMsg: null });
    }, ms);
  }, [setUI, stop]);

  useEffect(() => {
    if (!msg) {
      stop();
      remaining.current = 0;
      over.current = false;
      return;
    }
    const full = toastMs(msg.text, msg.err);
    if (over.current) {
      // A new message while the mouse is over the toast gets its own full time,
      // but the timer only starts when the mouse leaves.
      stop();
      remaining.current = full;
    } else {
      remaining.current = full;
      run(full);
    }
  }, [msg, setUI, run, stop]);

  useEffect(() => stop, [stop]);

  // The message under the mouse goes away with its dialog, without a mouseleave: carry on with the time that is left.
  useEffect(() => {
    if (!over.current) return;
    over.current = false;
    if (remaining.current > 0) run(remaining.current);
  }, [inDialog, run]);

  const onMouseEnter = () => {
    if (!msg) return;
    over.current = true;
    if (timer.current !== null) {
      clearTimeout(timer.current);
      timer.current = null;
      remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt.current));
    }
  };

  const onMouseLeave = () => {
    over.current = false;
    if (!msg || timer.current !== null) return;
    run(Math.max(0, remaining.current));
  };

  const box = (show: boolean) => (
    <div className={'toast' + (show ? ' show' : '') + (show && msg?.err ? ' err' : '')} role="status" aria-live="polite" onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}>{msg ? msg.text : ''}</div>
  );
  return <>{box(!!msg && !inDialog)}{inDialog && createPortal(box(!!msg), inDialog)}</>;
}
