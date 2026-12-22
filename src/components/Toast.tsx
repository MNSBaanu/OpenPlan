import { useEffect } from 'react';
import { toastMs } from '../lib/toast';
import { useStore } from '../store';

export function Toast() {
  const msg = useStore(s => s.toastMsg);
  const setUI = useStore(s => s.setUI);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setUI({ toastMsg: null }), toastMs(msg.text, msg.err));
    return () => clearTimeout(t);
  }, [msg, setUI]);
  return <div className={'toast' + (msg ? ' show' : '') + (msg && msg.err ? ' err' : '')} role="status" aria-live="polite">{msg ? msg.text : ''}</div>;
}
