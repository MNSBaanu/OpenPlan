import * as Y from 'yjs';
import OP from '../core';
import { S, useStore, setCollabHooks, syncProject, PREV_STORE } from '../store';
import { COLLAB_URL, DOC_KEY, SESSION_KEY } from './config';
import { COLLAB_OFF, type CollabInfo } from './types';
import { fromB64, importKey, newKeyText, open, randomId, seal, toB64 } from './crypto';
import { ROOT_TYPES, isEmpty, missingFrom, parts, readProject, writeProject } from './ydoc';
import { NAME_KEY, PRESENCE_EVERY_MS, Roster, cleanName, colorFor, pickColor, readPerson, type Person } from './presence';

type Mode = 'create' | 'join' | 'rejoin';
const MAX_KEPT = 1_500_000;   // characters: a bigger copy would leave too little browser storage for the plan itself
const COMPACT_AT = 200;   // ask the relay to merge its history once it holds this many entries
const ERRORS: Record<string, string> = {
  full: 'This live session has used up its storage. Save a file, then start a new session.',
  big: 'The plan is too large to share live.',
  slow: 'Too many changes at once. Slow down a little.',
  many: 'This live session is full: 50 people are already in it. Try again when someone has left.'
};

const setInfo = (patch: Partial<CollabInfo>) => useStore.setState({ collab: { ...useStore.getState().collab, ...patch } });

class Session {
  doc = new Y.Doc();
  um: Y.UndoManager | null = null;
  ws: WebSocket | null = null;
  seq = 0; logLen = 0; synced = false; closed = false; failures = 0; timer = 0; queued = false;
  chain: Promise<void> = Promise.resolve();
  myNext: number;
  me: Person;
  roster = new Roster();
  relayDoc: Y.Doc | null = null;   // what the relay sent on connecting, to see what it does not have yet
  greeted = false; keepTimer = 0; kept = '';
  beat = 0; nudge = 0; unsub: (() => void) | null = null;

  constructor(public room: string, public keyText: string, public key: CryptoKey, public mode: Mode) {
    // Every person allocates task and resource numbers from their own range, so two people adding a task
    // at the same moment can never pick the same number.
    this.myNext = (1 + Math.floor(Math.random() * (2 ** 20 - 1))) * 1_000_000;
    const id = randomId(9);
    let name = '';
    try { name = cleanName(localStorage.getItem(NAME_KEY)); } catch { /* storage unavailable */ }
    this.me = { id, name: name || 'Someone', color: colorFor(id), uid: null };
    this.doc.on('update', (u: Uint8Array, origin: unknown) => { if (origin !== 'net') { this.push(u); if (!this.sendable) this.keepSoon(); } });
    this.doc.on('afterTransaction', tr => { if (this.synced && tr.origin !== 'local' && tr.origin !== 'seed') this.queueRebuild(); });
  }

  link() { return location.origin + location.pathname + '#collab=' + this.room + '.' + this.keyText; }

  start() {
    setInfo({ status: 'connecting', peers: 0, link: this.link(), people: [], me: this.me });
    try { localStorage.setItem(SESSION_KEY, JSON.stringify({ room: this.room, key: this.keyText })); } catch { /* storage unavailable */ }
    window.addEventListener('pagehide', this.keep);
    document.addEventListener('visibilitychange', this.onHide);
    if (this.mode === 'rejoin' && this.restore()) this.activate();
    this.connect();
  }

  // ----- this browser's own copy of the shared document -----
  // Kept so that changes made without a connection are still part of the session after a reload.
  keep = () => {
    clearTimeout(this.keepTimer);
    if (!this.synced || this.closed) return;
    try {
      let state = Y.encodeStateAsUpdate(this.doc);
      // Another tab in the same session may have kept changes this one has not seen.
      const now = localStorage.getItem(DOC_KEY);
      if (now && now !== this.kept) {
        const other = this.readKept(now);
        try { if (other) state = Y.mergeUpdates([other, state]); } catch { /* a damaged copy is replaced */ }
      }
      const text = JSON.stringify({ room: this.room, d: toB64(state) });
      if (text.length > MAX_KEPT) { localStorage.removeItem(DOC_KEY); return; }
      localStorage.setItem(DOC_KEY, text);
      this.kept = text;
    } catch { /* storage full or unavailable */ }
  };
  keepSoon() { clearTimeout(this.keepTimer); this.keepTimer = window.setTimeout(this.keep, 300); }
  onHide = () => { if (document.visibilityState === 'hidden') this.keep(); };
  readKept(text: string | null): Uint8Array | null {
    try {
      const saved = JSON.parse(text || 'null');
      return saved && saved.room === this.room && typeof saved.d === 'string' ? fromB64(saved.d) : null;
    } catch { return null; }
  }
  restore(): boolean {
    try {
      const state = this.readKept(localStorage.getItem(DOC_KEY));
      if (!state) return false;
      const test = new Y.Doc();   // a damaged copy must not end up in the real document
      Y.applyUpdate(test, state);
      const ok = !isEmpty(test);
      test.destroy();
      if (ok) Y.applyUpdate(this.doc, state, 'net');
      return ok;
    } catch { return false; }
  }

  connect() {
    if (this.closed) return;
    const ws = new WebSocket(COLLAB_URL.replace(/^http/, 'ws') + '/room/' + this.room);
    this.ws = ws;
    this.relayDoc?.destroy();
    this.relayDoc = this.synced ? new Y.Doc() : null;
    this.logLen = 0;
    this.seq = 0;   // the relay sends its history again, and its numbers start over if the room had expired
    ws.onmessage = e => { this.chain = this.chain.then(() => this.handle(String(e.data))).catch(() => { /* a bad message must not stop the rest */ }); };
    ws.onclose = () => {
      if (this.closed || this.ws !== ws) return;
      this.sendable = false;
      this.roster.clear();
      setInfo({ status: this.synced ? 'offline' : 'connecting', peers: 0, people: [] });
      this.failures++;
      if (!this.synced && this.failures >= 4) { this.fail('Could not reach the live-session server. Check your connection and try again.'); return; }
      this.timer = window.setTimeout(() => this.connect(), Math.min(30_000, 1000 * 2 ** Math.min(this.failures, 5)));
    };
  }

  async push(update: Uint8Array) {
    const ws = this.ws;
    if (!ws || ws.readyState !== 1 || !this.sendable) return;
    ws.send(JSON.stringify({ t: 'u', d: await seal(this.key, update) }));
  }
  sendable = false;

  async handle(text: string) {
    const m = JSON.parse(text);
    if (m.t === 'u') {
      const update = await open(this.key, m.d);
      if (this.relayDoc) Y.applyUpdate(this.relayDoc, update);
      Y.applyUpdate(this.doc, update, 'net');
      this.seq = Math.max(this.seq, m.seq); this.logLen++;
      this.maybeCompact();
    } else if (m.t === 'a') {
      this.seq = Math.max(this.seq, m.seq); this.logLen++;
      this.maybeCompact();
    } else if (m.t === 'ready') {
      this.sendable = true;
      this.failures = 0;
      this.logLen = m.count;
      await this.ready();
    } else if (m.t === 'p' && typeof m.d === 'string') {
      try {
        const person = readPerson(JSON.parse(new TextDecoder().decode(await open(this.key, m.d))));
        if (person && person.id !== this.me.id && this.roster.update(person)) { this.publish(); this.sendPresence(); }
      } catch { /* a presence message that cannot be read is ignored */ }
    } else if (m.t === 'n') {
      setInfo({ peers: m.n });
      this.sendPresence();   // someone joined or left: tell the newcomer who we are
    } else if (m.t === 'err' && m.m === 'many' && !this.synced) {
      this.fail(ERRORS.many);
    } else if (m.t === 'err') {
      S().toast(ERRORS[m.m] || 'The live session reported a problem.', true);
    }
  }

  // ----- who is here -----
  async sendPresence() {
    const ws = this.ws;
    if (!ws || ws.readyState !== 1 || !this.sendable) return;
    const color = pickColor(this.me, this.roster.list());
    if (color !== this.me.color) { this.me = { ...this.me, color }; this.publish(); }
    this.me = { ...this.me, uid: S().sel[0] ?? null };
    ws.send(JSON.stringify({ t: 'p', d: await seal(this.key, new TextEncoder().encode(JSON.stringify(this.me))) }));
  }
  publish() { setInfo({ people: this.roster.list(), me: this.me }); }
  setName(name: string) {
    this.me = { ...this.me, name: cleanName(name) || 'Someone' };
    this.publish();
    this.sendPresence();
  }
  startPresence() {
    if (this.beat) return;
    this.beat = window.setInterval(() => { if (this.roster.prune()) this.publish(); this.sendPresence(); }, PRESENCE_EVERY_MS);
    this.unsub = useStore.subscribe((now, before) => {
      if (now.sel === before.sel) return;
      clearTimeout(this.nudge);
      this.nudge = window.setTimeout(() => { this.sendPresence(); }, 150);
    });
  }

  async ready() {
    this.startPresence();
    this.sendPresence();
    if (this.synced) {
      // Reconnected: send what the relay does not have, so changes made while offline reach the others.
      const mine = this.relayDoc && missingFrom(this.doc, this.relayDoc);
      this.relayDoc?.destroy();
      this.relayDoc = null;
      if (mine) this.push(mine);
      setInfo({ status: 'live' });
      this.greet();
      this.maybeCompact();
      return;
    }
    if (isEmpty(this.doc)) {
      if (this.mode === 'join') { this.fail('This live session has ended, or the link is wrong. Ask for a new link.'); return; }
      // A new session, or an old one that expired: start it from the plan on this computer.
      const mine = JSON.parse(JSON.stringify(S().p));
      writeProject(this.doc, null, mine, 'seed');
    }
    this.activate();
    setInfo({ status: 'live' });
    this.greet();
    this.maybeCompact();
  }

  greet() {
    if (this.greeted) return;
    this.greeted = true;
    S().toast(this.mode === 'create' ? 'Live session started. Share the invite link.'
      : this.mode === 'join' ? 'Joined the live session'
      : this.replaced ? 'Reconnected. The session has a newer plan. Your copy is under File › Open › Restore Previous Project.'
      : 'Reconnected to the live session');
  }
  replaced = false;   // rejoined, and the plan on this computer was not the same as the session's

  // From here on the shared document is the open plan, and edits go into it.
  activate() {
    if (this.mode !== 'create') {
      // Joining: keep the plan that was open so it can be brought back (unless it is the same plan).
      const strip = (p: any) => { const c = JSON.parse(JSON.stringify(OP.model.normalize(p))); delete c.nextUid; return JSON.stringify(c); };
      if (strip(JSON.parse(JSON.stringify(S().p))) !== strip(readProject(this.doc))) {
        try { localStorage.setItem(PREV_STORE, JSON.stringify(S().p)); this.replaced = true; } catch { /* storage unavailable */ }
      }
    }
    // Pick a number range that nothing in the plan already uses.
    const used = readProject(this.doc);
    const top = Math.max(0, ...used.tasks.map(t => t.uid), ...used.resources.map(r => r.uid));
    if (top >= this.myNext && top < this.myNext + 1_000_000) this.myNext = top + 1;
    const p = parts(this.doc);
    this.um = new Y.UndoManager(ROOT_TYPES.map(k => p[k]) as Y.AbstractType<any>[], { trackedOrigins: new Set(['local']), captureTimeout: 0 });
    const mirror = () => useStore.setState({ undo: new Array(this.um!.undoStack.length).fill(''), redo: new Array(this.um!.redoStack.length).fill('') });
    for (const ev of ['stack-item-added', 'stack-item-popped', 'stack-cleared'] as const) this.um.on(ev, mirror);
    this.synced = true;
    setCollabHooks({
      onCommit: (prev, next) => { writeProject(this.doc, prev, next, 'local'); this.myNext = next.nextUid; },
      undo: () => { this.um?.undo(); }, redo: () => { this.um?.redo(); }
    });
    this.rebuild();
  }

  queueRebuild() {
    if (this.queued) return;
    this.queued = true;
    queueMicrotask(() => { this.queued = false; this.rebuild(); });
  }

  rebuild() {
    const p = readProject(this.doc);
    OP.model.normalize(p);
    p.nextUid = this.myNext;
    syncProject(p);
  }

  maybeCompact() {
    if (this.logLen < COMPACT_AT || !this.synced || !this.sendable || !this.ws || this.ws.readyState !== 1 || this.seq <= 0) return;
    const upTo = this.seq, ws = this.ws;
    this.logLen = 1;
    seal(this.key, Y.encodeStateAsUpdate(this.doc)).then(d => { if (ws.readyState === 1) ws.send(JSON.stringify({ t: 's', upTo, d })); });
  }

  fail(message: string) {
    S().toast(message, true);
    this.leave();
  }

  leave() {
    this.closed = true;
    clearTimeout(this.timer); clearTimeout(this.nudge); clearInterval(this.beat); clearTimeout(this.keepTimer);
    window.removeEventListener('pagehide', this.keep);
    document.removeEventListener('visibilitychange', this.onHide);
    this.unsub?.();
    try { this.ws?.close(); } catch { /* already closed */ }
    setCollabHooks(null);
    this.um?.destroy();
    this.doc.destroy();
    this.relayDoc?.destroy();
    try { localStorage.removeItem(DOC_KEY); localStorage.removeItem(SESSION_KEY); } catch { /* storage unavailable */ }
    if (current === this) current = null;
    useStore.setState({ collab: COLLAB_OFF, undo: [], redo: [] });
  }
}

let current: Session | null = null;

export async function startSession() {
  if (current) return;
  const keyText = newKeyText();
  current = new Session(randomId(), keyText, await importKey(keyText), 'create');
  current.start();
}

export async function joinSession(room: string, keyText: string, mode: Exclude<Mode, 'create'> = 'join') {
  if (current && current.room === room) return;
  current?.leave();
  let key: CryptoKey;
  try { key = await importKey(keyText); } catch { S().toast('This invite link is damaged. Ask for it again.', true); return; }
  current = new Session(room, keyText, key, mode);
  current.start();
}

export function leaveSession() {
  current?.leave();
  S().toast('Left the live session. The plan stays on this computer.');
}

// Change the name other people see (and put on comments); remembered on this computer.
export function setMyName(name: string) {
  const clean = cleanName(name);
  try { if (clean) localStorage.setItem(NAME_KEY, clean); else localStorage.removeItem(NAME_KEY); } catch { /* storage unavailable */ }
  current?.setName(clean);
}
