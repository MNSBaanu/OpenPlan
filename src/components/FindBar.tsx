import { useState } from 'react';
import { S, focusKey, useApp } from '../store';
import { findTasks, nextMatch } from '../lib/find';
import { showTask } from '../views/GanttView';
import Icon from './Icon';

export const FIND_ID = 'find-task';

// Opens the search box, or goes back to it when it is open already.
export function openFind() {
  if (S().view !== 'gantt') S().setView('gantt');
  S().setUI({ find: true, menu: null });
  requestAnimationFrame(() => { const el = document.getElementById(FIND_ID) as HTMLInputElement | null; el?.focus(); el?.select(); });
}

// Find a task by name: Enter selects the next match, Shift+Enter the previous one.
export default function FindBar() {
  const st = useApp();
  const [text, setText] = useState('');
  const matches = findTasks(st, text), at = matches.findIndex(m => m.uid === st.sel[0]);
  const go = (dir: 1 | -1) => {
    const m = nextMatch(st, matches, st.sel[0], dir);
    if (!m) return;
    if (m.open.length) st.setUI({ collapsed: { ...st.collapsed, ...Object.fromEntries(m.open.map(k => [k, false])) } });
    st.select([m.uid], m.uid);
    requestAnimationFrame(() => showTask(m.uid));
  };
  const close = () => {
    st.setUI({ find: false });
    if (st.sel.length) focusKey(st.sel[0] + ':name', false);   // carry on from the task that was found
  };
  const count = !text.trim() ? '' : !matches.length ? (st.filter === 'all' ? 'No matches' : 'No matches in the tasks shown')
    : at >= 0 ? at + 1 + ' of ' + matches.length : matches.length + (matches.length === 1 ? ' match' : ' matches');
  return (
    <div className="findbar" role="search" onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } }}>
      <Icon name="search" />
      <input id={FIND_ID} className="inp" type="text" value={text} placeholder="Find a task by name" aria-label="Find a task by name" autoComplete="off" spellCheck={false}
        onChange={e => setText(e.target.value)}
        onKeyDown={e => { if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); go(e.shiftKey ? -1 : 1); } }} />
      <button className="icon-btn" title="Previous match (Shift+Enter)" aria-label="Previous match" disabled={!matches.length} onClick={() => go(-1)}><Icon name="up" /></button>
      <button className="icon-btn" title="Next match (Enter)" aria-label="Next match" disabled={!matches.length} onClick={() => go(1)}><Icon name="down" /></button>
      <span className="muted" role="status">{count}</span>
      <button className="icon-btn find-close" title="Close (Esc)" aria-label="Close the search" onClick={close}><Icon name="x" /></button>
    </div>
  );
}
