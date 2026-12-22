import type { Row } from '../types';
import { gridItems, type GridInput, type GroupItem } from './grid';

export interface Match { uid: number; open: string[] }   // `open`: the collapsed summaries and groups that hide it

// Tasks whose name contains the text, ignoring case, in the order they are shown. Tasks inside collapsed summaries
// and groups are included; tasks that the filter leaves out are not.
export function findTasks(st: GridInput, text: string): Match[] {
  const q = text.trim().toLowerCase(), out: Match[] = [], seen = new Set<number>();
  if (!q) return out;
  let group = '';
  gridItems({ ...st, collapsed: {} }).forEach(it => {
    if ((it as GroupItem).group) { group = (it as GroupItem).key; return; }
    const r = it as Row, uid = r.task.uid;
    // Grouped by resource, a task is listed once for each person: count it once.
    if (seen.has(uid) || !r.task.name.toLowerCase().includes(q)) return;
    seen.add(uid);
    const holders = group ? [group] : [];
    if (!group) for (let i = r.parent; i >= 0; i = st.s.rows[i].parent) holders.push(String(st.s.rows[i].task.uid));
    out.push({ uid, open: holders.filter(k => st.collapsed[k]) });
  });
  return out;
}

// The match after (or before) the selected task, wrapping around. The selected task need not be a match itself.
export function nextMatch(st: GridInput, matches: Match[], selected: number | undefined, dir: 1 | -1): Match | null {
  if (!matches.length) return null;
  const at = matches.findIndex(m => m.uid === selected), n = matches.length;
  if (at >= 0) return matches[(at + dir + n) % n];
  const order = new Map<number, number>();
  gridItems({ ...st, collapsed: {} }).forEach((it, i) => { if (!(it as GroupItem).group && !order.has((it as Row).task.uid)) order.set((it as Row).task.uid, i); });
  const from = selected == null ? undefined : order.get(selected);
  if (from == null) return dir > 0 ? matches[0] : matches[n - 1];
  const pos = (m: Match) => order.get(m.uid)!;
  return dir > 0 ? matches.find(m => pos(m) > from) || matches[0] : matches.filter(m => pos(m) < from).pop() || matches[n - 1];
}
