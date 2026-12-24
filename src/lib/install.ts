import { useSyncExternalStore } from 'react';
import { S } from '../store';

// "Install app": Chrome, Edge and similar browsers send `beforeinstallprompt` when OpenPlan can be installed and is
// not installed yet. The event is kept until someone clicks an install button. Other browsers never send it, so the
// buttons stay hidden there. This file is loaded at start-up, because the event can come before a page is shown.
interface InstallEvent extends Event { prompt(): Promise<unknown> }

let waiting: InstallEvent | null = null;
const listeners = new Set<() => void>();
const set = (e: InstallEvent | null) => { waiting = e; listeners.forEach(f => f()); };

window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); set(e as InstallEvent); });
// Also sent after installing from the browser's own menu or address bar.
window.addEventListener('appinstalled', () => { set(null); S().toast('OpenPlan is installed. Open it like any other app.'); });

const subscribe = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
export const useCanInstall = () => useSyncExternalStore(subscribe, () => !!waiting);

export function installApp() {
  const e = waiting;
  // The browser accepts each event once. After "Cancel" it sends a new one when it is ready to ask again.
  set(null);
  e?.prompt().catch(() => S().toast('Could not start the installation. Try the install icon in the address bar.', true));
}
