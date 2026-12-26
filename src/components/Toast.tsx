import { useCallback, useEffect, useRef } from 'react';
import { toastMs } from '../lib/toast';
import { useStore } from '../store';

export function Toast() {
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

  return <div className={'toast' + (msg ? ' show' : '') + (msg && msg.err ? ' err' : '')} role="status" aria-live="polite" onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}>{msg ? msg.text : ''}</div>;
}
