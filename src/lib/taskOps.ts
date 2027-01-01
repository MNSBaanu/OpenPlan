import OP from '../core';
import { ask, S, focusKey, rowByUid } from '../store';
import { modKeyLabel } from './shortcuts';
import { count } from './count';
import type { Calendar, Project, Task } from '../types';

const U = OP.util, M = OP.model;

/* ---------- task-type rules (fixed units / work / duration, effort driven) ---------- */

const hpd = (p: Project) => +p.hoursPerDay || 8;
const round = (v: number) => Math.round(v * 100) / 100;
const resIn = (p: Project, uid: number) => p.resources.find(r => r.uid === uid);

export function taskWork(p: Project, t: Task) { return M.workUnits(p, t) * hpd(p) * (t.milestone ? 0 : +t.duration || 0); }

function scaleUnits(p: Project, t: Task, f: number) {
  t.assignments.forEach(a => {
    const r = resIn(p, a.res);
    if (r && r.kind === 'Work') a.units = Math.max(1, Math.round(a.units * f * 10) / 10);
  });
}

export function setDuration(p: Project, t: Task, d: number) {
  const old = +t.duration || 0;
  if (t.type === 'FixedWork' && old > 0 && d > 0 && M.workUnits(p, t) > 0) scaleUnits(p, t, old / d);
  t.duration = d;
  t.milestone = d === 0;
}

export function setWork(p: Project, t: Task, hours: number): string {
  const u = M.workUnits(p, t), d = +t.duration || 0;
  if (!u) return 'Assign a person to this task before entering work.';
  if (t.type === 'FixedDuration' && d > 0) scaleUnits(p, t, hours / (d * u * hpd(p)));
  else { t.duration = round(hours / (u * hpd(p))); t.milestone = t.duration === 0; }
  return '';
}

// Effort-driven tasks keep their total work when people are added or removed.
export function changeAssignments(p: Project, t: Task, fn: () => void) {
  const before = taskWork(p, t), u0 = M.workUnits(p, t);
  fn();
  const u1 = M.workUnits(p, t);
  if (!t.effortDriven || !u0 || !u1 || u0 === u1 || t.milestone) return;
  if (t.type === 'FixedDuration') scaleUnits(p, t, u0 / u1);
  else t.duration = round(before / (u1 * hpd(p)));
}

export function setUnits(p: Project, t: Task, k: number, units: number) {
  const before = taskWork(p, t);
  t.assignments[k].units = units;
  const r = resIn(p, t.assignments[k].res);
  if (t.type === 'FixedWork' && r && r.kind === 'Work' && before > 0) t.duration = round(before / (M.workUnits(p, t) * hpd(p)));
}

/* ---------- helpers ---------- */

export const findTask = (p: Project, uid: number) => p.tasks.find(t => t.uid === uid)!;

function selIndexes(p: Project): number[] {
  const idx = M.indexByUid(p);
  return S().sel.map(u => idx[u]).filter((i: number | undefined) => i != null).sort((a: number, b: number) => a - b);
}

// Top-most selected tasks (children of a selected summary move with it).
function selectedBlocks(p: Project): number[] {
  const out: number[] = [];
  let coveredTo = -1;
  selIndexes(p).forEach(i => {
    if (i < coveredTo) return;
    out.push(i);
    coveredTo = M.subtreeEnd(p, i);
  });
  return out;
}

function wouldLoop(mutate: (p: Project) => void) {
  const trial: Project = U.clone(S().p);
  mutate(trial);
  return OP.schedule(trial, { cycleOnly: true }).cycle.length > 0;
}

/* ---------- commands ---------- */

export function setPreds(uid: number, text: string): boolean {
  const st = S(), res = M.parsePreds(st.p, text, uid);
  if (res.errors.length) {
    st.toast('Could not read "' + res.errors.join(', ') + '". Use task IDs, e.g. 3, 5SS+2d, 7FF.', true);
    return false;
  }
  if (wouldLoop(p => { findTask(p, uid).preds = res.preds; })) { st.toast('That link would create a dependency loop.', true); return false; }
  st.commit(p => { findTask(p, uid).preds = res.preds; });
  return true;
}

export function addLink(fromUid: number, toUid: number): boolean {
  const st = S(), target = st.p.tasks.find(t => t.uid === toUid);
  if (!target || fromUid === toUid) return false;
  if (target.preds.some(l => l.uid === fromUid)) { st.toast('Those tasks are already linked.'); return false; }
  const add = (p: Project) => { findTask(p, toUid).preds.push({ uid: fromUid, type: 'FS', lag: 0 }); };
  if (wouldLoop(add)) { st.toast('That link would create a dependency loop.', true); return false; }
  st.commit(add);
  return true;
}

// Move a task's start to `ns`. The date is kept as a "start no earlier than" constraint (or moves the actual start
// or a fixed date), and the toast says so. `extra` also changes the task in the same step (used when dragging the left edge).
export function pinStart(uid: number, ns: number, extra?: (t: any, p: any) => void) {
  const st = S(), r = rowByUid(uid)!, cal = st.s.cal, t0 = r.task;
  const shift = cal.indexOf(ns) - cal.indexOf(r.startDn);
  const report = (msg: string) => {
    const after = rowByUid(uid);
    st.toast(after && after.startDn > ns ? msg + '. Its predecessors keep it from starting before ' + U.fmt(after.startDn) + '.' : msg + ` (${modKeyLabel()}+Z undoes it)`);
  };
  if (t0.actualStart) {
    st.commit(p => { const t = findTask(p, uid); t.actualStart = U.iso(ns); extra?.(t, p); });
    report('Actual start moved to ' + U.fmt(ns));
  } else if (t0.constraint === 'MSO' || t0.constraint === 'MFO') {
    // Hard constraints move with the bar instead of being replaced.
    st.commit(p => {
      const t = findTask(p, uid), cd = U.parseDate(t.constraintDate);
      t.constraintDate = t.constraint === 'MSO' || cd == null ? U.iso(ns) : U.iso(cal.date(Math.max(0, cal.indexOf(cd) + shift)));
      extra?.(t, p);
    });
    report(M.CONSTRAINTS[t0.constraint] + ' date moved');
  } else {
    const apply = () => {
      S().commit(p => { const t = findTask(p, uid); t.constraint = 'SNET'; t.constraintDate = U.iso(ns); extra?.(t, p); });
      report('Start pinned: no earlier than ' + U.fmt(ns));
    };
    if (t0.constraint === 'ASAP' || t0.constraint === 'SNET') apply();
    else ask('Replace the “' + M.CONSTRAINTS[t0.constraint] + '” constraint with “Start no earlier than ' + U.fmt(ns) + '”?', apply, 'Replace');
  }
}

// A start date typed in the table. It works like dragging the bar.
export function setStart(uid: number, dn: number): boolean {
  const st = S(), r = rowByUid(uid), cal = st.s.cal;
  if (!r || r.summary) return false;
  const first = U.parseDate(st.p.start), done = U.parseDate(r.task.actualFinish);
  if (first != null && dn < first) {
    st.toast('The project starts on ' + U.fmt(first) + '. To start earlier, change the start date in Project Information.', true);
    return false;
  }
  const ns = cal.date(cal.indexOf(dn));   // a day off becomes the next working day
  if (done != null && ns > done) { st.toast('This task finished on ' + U.fmt(done) + ', so it can’t start later than that.', true); return false; }
  if (ns !== r.startDn) pinStart(uid, ns);
  return true;
}

// A finish date typed in the table. It changes the duration, or the date itself when the finish is a fixed one.
// The change is tried on a copy first, because a link or constraint can decide the finish whatever the duration is.
export function setFinish(uid: number, dn: number): boolean {
  const st = S(), r = rowByUid(uid), cal = st.s.cal;
  if (!r || r.summary) return false;
  if (r.duration === 0 && !r.task.actualFinish) return setStart(uid, dn);   // a milestone is a single day
  if (dn < r.startDn) { st.toast('The finish can’t be before the start (' + U.fmt(r.startDn) + ').', true); return false; }
  const end = cal.finishIndex(dn), nf = cal.date(end - 1);   // a day off becomes the working day before it
  if (nf === r.finishDn) return true;
  const span = end - r.es, inside = (d: number) => (r.task.splits || []).reduce((a: number, sp: any) => a + (sp.at > 0 && sp.at < d ? +sp.gap || 0 : 0), 0);
  let nd = span;
  for (let i = 0; i < 3; i++) nd = span - inside(nd);
  const apply = (p: Project) => {
    const t = findTask(p, uid);
    if (t.actualFinish) t.actualFinish = U.iso(nf);
    else if (t.constraint === 'MFO' && !t.actualStart) t.constraintDate = U.iso(nf);
    else setDuration(p, t, round(nd));
  };
  const fixed = r.task.actualFinish || (r.task.constraint === 'MFO' && !r.task.actualStart);
  if (!fixed && nd > M.MAX_DAYS) { st.toast('A task can last up to ' + M.MAX_DAYS + ' days.', true); return false; }
  const trial: Project = U.clone(st.p);
  if (fixed || nd > 0) apply(trial);
  if (OP.schedule(trial).rows.find((x: any) => x.task.uid === uid).finishDn !== nf) {
    st.toast('A link, split or constraint on this task decides when it finishes, so it can’t be ' + U.fmt(nf) + '. Change that in the task details first.', true);
    return false;
  }
  st.commit(apply);
  st.toast((r.task.actualFinish ? 'Actual finish moved to ' + U.fmt(nf) : fixed ? M.CONSTRAINTS.MFO + ' date moved'
    : 'Duration is now ' + M.fmtDuration(round(nd)) + ', finishing ' + U.fmt(nf)) + ` (${modKeyLabel()}+Z undoes it)`);
  return true;
}

export function addTask(milestone: boolean) {
  const st = S(), p = st.p, ids = selIndexes(p);
  let pos: number, lvl: number;
  if (ids.length) {
    const i = ids[ids.length - 1];
    if (M.isSummary(p, i) && !st.collapsed[p.tasks[i].uid]) { pos = i + 1; lvl = p.tasks[i].level + 1; }
    else { pos = M.subtreeEnd(p, i); lvl = p.tasks[i].level; }
  } else {
    pos = p.tasks.length;
    lvl = pos ? p.tasks[pos - 1].level : 1;
  }
  let uid = 0;
  st.commit(pp => {
    const t = M.newTask(pp, { name: milestone ? 'New milestone' : 'New task', level: lvl, duration: milestone ? 0 : 1, milestone });
    uid = t.uid;
    pp.tasks.splice(pos, 0, t);
  });
  st.setUI({ view: 'gantt', filter: 'all', group: 'none' });
  st.select([uid], uid);
  focusKey(uid + ':name');
}

export function addTaskNamed(name: string) {
  const st = S(), p = st.p, last = p.tasks[p.tasks.length - 1];
  const lvl = last ? (M.isSummary(p, p.tasks.length - 1) ? last.level + 1 : last.level) : 1;
  let uid = 0;
  st.commit(pp => { const t = M.newTask(pp, { name, level: lvl }); uid = t.uid; pp.tasks.push(t); });
  st.select([uid], uid);
  return uid;
}

export function indent(dir: 1 | -1) {
  S().commit(p => {
    selectedBlocks(p).forEach(i => {
      const end = M.subtreeEnd(p, i), t = p.tasks[i];
      if (dir > 0 && (i === 0 || t.level > p.tasks[i - 1].level)) return;
      if (dir < 0 && t.level <= 1) return;
      for (let k = i; k < end; k++) p.tasks[k].level += dir;
    });
    M.normalizeLevels(p);
  });
}

export function move(dir: 1 | -1) {
  const st = S(), blocks = selectedBlocks(st.p);
  if (blocks.length !== 1) { st.toast('Select one task (or one summary) to move.'); return; }
  st.commit(p => {
    const i = blocks[0], end = M.subtreeEnd(p, i), lv = p.tasks[i].level;
    let k: number;
    if (dir < 0) {
      for (k = i - 1; k >= 0 && p.tasks[k].level > lv; k--);
      if (k < 0 || p.tasks[k].level !== lv) return false;
      const block = p.tasks.splice(i, end - i);
      p.tasks.splice(k, 0, ...block);
    } else {
      if (end >= p.tasks.length || p.tasks[end].level !== lv) return false;
      const end2 = M.subtreeEnd(p, end);
      const block = p.tasks.splice(i, end - i);
      p.tasks.splice(end2 - block.length, 0, ...block);
    }
  });
}

// Copies each block (a task with its subtasks) to just after the last one, and returns the uids of the copies.
// Links between copied tasks point to the copies; links to other tasks are kept.
export function duplicateBlocks(p: Project, blocks: number[]): number[] {
  if (!blocks.length) return [];
  const last = blocks[blocks.length - 1], level = p.tasks[last].level;
  const newUid = new Map<number, number>();
  const copies = blocks.flatMap(i => p.tasks.slice(i, M.subtreeEnd(p, i)).map(t => {
    // Progress and actual dates belong to the original's work, and comments to the talk about it.
    const { uid, ...fields } = U.clone(t) as Task;
    const copy: Task = M.newTask(p, { ...fields, percent: 0, actualStart: '', actualFinish: '', comments: [] });
    // Every block becomes a sibling of the last one, so a copy never lands inside a task that was not its parent.
    copy.level += level - p.tasks[i].level;
    newUid.set(uid, copy.uid);
    return copy;
  }));
  copies.forEach(t => t.preds.forEach(l => { l.uid = newUid.get(l.uid) ?? l.uid; }));
  p.tasks.splice(M.subtreeEnd(p, last), 0, ...copies);
  return copies.map(t => t.uid);
}

export function duplicateSelected() {
  const st = S(), blocks = selectedBlocks(st.p);
  if (!blocks.length) return;
  if (wouldLoop(p => { duplicateBlocks(p, blocks); })) { st.toast('Copying these tasks here would create a dependency loop.', true); return; }
  let uids: number[] = [];
  st.commit(p => { uids = duplicateBlocks(p, blocks); });
  st.select(uids);
  st.toast('Duplicated ' + uids.length + ' task' + (uids.length === 1 ? '' : 's'));
}

export function linkSelected() {
  const st = S(), ids = selIndexes(st.p);
  if (ids.length < 2) { st.toast('Select two or more tasks to link.'); return; }
  const link = (p: Project) => {
    for (let k = 1; k < ids.length; k++) {
      const a = p.tasks[ids[k - 1]], b = p.tasks[ids[k]];
      if (!b.preds.some(l => l.uid === a.uid)) b.preds.push({ uid: a.uid, type: 'FS', lag: 0 });
    }
  };
  if (wouldLoop(link)) { st.toast('Linking these tasks would create a dependency loop.', true); return; }
  st.commit(link);
}

export function unlinkSelected() {
  const st = S(), set = new Set(st.sel);
  st.commit(p => {
    p.tasks.forEach(t => {
      if (st.sel.length === 1 && set.has(t.uid)) t.preds = [];
      else if (set.has(t.uid)) t.preds = t.preds.filter(l => !set.has(l.uid));
    });
  });
}

export function deleteSelected() {
  const st = S(), blocks = selectedBlocks(st.p);
  if (!blocks.length) return;
  const uids: number[] = [];
  blocks.forEach(i => { for (let k = i; k < M.subtreeEnd(st.p, i); k++) uids.push(st.p.tasks[k].uid); });
  const run = () => { S().commit(p => { M.removeTasks(p, uids); }); S().select([]); };
  if (uids.length > 1) ask('Delete ' + uids.length + ' tasks (including subtasks)?', run, 'Delete');
  else run();
}

export function setPercent(uid: number, v: number) {
  const r = rowByUid(uid);
  if (!r) return;
  S().commit(p => {
    const t = findTask(p, uid);
    t.percent = v;
    if (v > 0 && !t.actualStart) t.actualStart = U.iso(r.startDn);
    if (v >= 100 && !t.actualFinish) t.actualFinish = U.iso(r.finishDn);
    if (v < 100) t.actualFinish = '';
    if (v === 0) t.actualStart = '';
  });
}

export function markPercent(v: number) {
  const st = S(), rows = st.sel.map(rowByUid).filter((r: any) => r && !r.summary);
  if (!rows.length) { st.toast('Select tasks first (summaries are updated from their subtasks).'); return; }
  st.commit(p => {
    rows.forEach((r: any) => {
      const t = findTask(p, r.task.uid);
      t.percent = v;
      if (v > 0 && !t.actualStart) t.actualStart = U.iso(r.startDn);
      if (v >= 100) { if (!t.actualFinish) t.actualFinish = U.iso(r.finishDn); } else t.actualFinish = '';
      if (v === 0) t.actualStart = '';
    });
  });
}

// Set progress on every task to what the plan says should be done by the status date.
type OnTrackMark = { uid: any; prev: [any, any, any]; set: [any, any, any] };

export function updateAsScheduled() {
  const st = S(), s = st.s, statusIdx = s.cal.finishIndex(s.statusDn);
  const fields = (t: any): [any, any, any] => [t.percent, t.actualStart, t.actualFinish];
  const same = (a: any[], b: any[]) => a.every((v, i) => (v || '') === (b[i] || ''));
  const marks: OnTrackMark[] | undefined = (st.p as any).onTrackMarks;
  if (marks?.length && marks.every(m => { const t = findTask(st.p, m.uid); return t && same(fields(t), m.set); })) {
    st.commit(p => {
      marks.forEach(m => { const t = findTask(p, m.uid); [t.percent, t.actualStart, t.actualFinish] = m.prev; });
      delete (p as any).onTrackMarks;
    });
    st.toast('Removed on-track progress from ' + count(marks.length, 'task'));
    return;
  }
  const changed: OnTrackMark[] = [];
  let n = 0;
  st.commit(p => {
    s.rows.forEach((r: any) => {
      if (r.summary) return;
      const t = findTask(p, r.task.uid), sp = r.ef - r.es;
      let pct = sp > 0 ? Math.max(0, Math.min(1, (statusIdx - r.es) / sp)) : (statusIdx >= r.es ? 1 : 0);
      pct = Math.round(pct * 100);
      if (pct <= (+t.percent || 0)) return;
      const prev = fields(t);
      t.percent = pct; n++;
      if (!t.actualStart) t.actualStart = U.iso(r.startDn);
      if (pct >= 100 && !t.actualFinish) t.actualFinish = U.iso(r.finishDn);
      changed.push({ uid: r.task.uid, prev, set: fields(t) });
    });
    if (changed.length) (p as any).onTrackMarks = changed;
  });
  st.toast(n ? 'Updated ' + count(n, 'task') + ' to ' + U.fmt(s.statusDn) : 'Nothing to update — tasks are already at or ahead of the status date. To clear progress, select tasks and click 0%.');
}

export function setBaseline() {
  const run = () => {
    const st = S();
    st.setUI({ showBaseline: true });
    st.commit(p => { OP.setBaseline(p); if (p.status === 'Draft') p.status = 'Baselined'; });
    st.toast('Baseline saved — variances and earned value are now measured against it');
  };
  if (S().p.baseline) ask('Replace the existing baseline with the current plan?', run, 'Replace');
  else run();
}

export function clearBaseline() {
  ask('Clear the baseline?', () => S().commit(p => { p.baseline = null; }), 'Clear');
}

export function levelAll() {
  const st = S();
  let res: any = null;
  st.commit(p => { res = OP.level(p); });
  if (!res || (!res.moved && !res.unresolved.length)) st.toast('No overallocations to level.');
  else if (res.unresolved.length) st.toast('Leveled ' + count(res.moved, 'task') + '. Still overallocated: ' + res.unresolved.join(', ') + ' (assigned above max units, or on tasks that cannot move: started, in progress or Must start/finish on)', true);
  else st.toast('Leveled — delayed ' + res.moved + ' task' + (res.moved === 1 ? '' : 's'));
}

export function clearLeveling() { S().commit(p => { p.tasks.forEach(t => { t.levelDelay = 0; }); }); }

// The day number of each occurrence: every N weeks or months from `first`, or every N working days.
export function recurringDates(cal: Calendar, first: number, count: number, every: number, unit: string): number[] {
  return Array.from({ length: count }, (_, k) => {
    if (unit === 'week') return first + k * 7 * every;
    if (unit === 'day') return cal.date(cal.indexOf(first) + k * every);
    // Clamp to the month's last day so "every month from 31 Jan" gives 28/29 Feb, not 3 Mar.
    const dt = U.toDate(first), y = dt.getUTCFullYear(), m = dt.getUTCMonth() + k * every;
    const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return Math.round(Date.UTC(y, m, Math.min(dt.getUTCDate(), last)) / 864e5);
  });
}

export function createRecurring(o: { name: string; duration: number; first: number; count: number; every: number; unit: string }) {
  const st = S(), cal = st.s.cal, ids = selIndexes(st.p);
  const pos = ids.length ? M.subtreeEnd(st.p, ids[ids.length - 1]) : st.p.tasks.length;
  const lvl = ids.length ? st.p.tasks[ids[ids.length - 1]].level : 1;
  let head = 0;
  st.commit(p => {
    const summary = M.newTask(p, { name: o.name, level: lvl, notes: 'Recurring: every ' + o.every + ' ' + o.unit + (o.every > 1 ? 's' : '') + ', ' + count(o.count, 'time') });
    head = summary.uid;
    const list = [summary];
    recurringDates(cal, o.first, o.count, o.every, o.unit).forEach((dn, k) => {
      list.push(M.newTask(p, { name: o.name + ' ' + (k + 1), level: lvl + 1, duration: o.duration, milestone: o.duration === 0, constraint: 'SNET', constraintDate: U.iso(dn) }));
    });
    p.tasks.splice(pos, 0, ...list);
  });
  st.select([head], head);
}

export function addResource() {
  const st = S();
  let uid = 0;
  st.commit(p => {
    // A new person reports to the first Work resource; a material or a cost is never a boss.
    const boss = p.resources.find(x => x.kind === 'Work');
    const r = M.newResource(p, { name: '', type: 'Full-time', reportsTo: boss ? boss.uid : null });
    uid = r.uid;
    p.resources.push(r);
  });
  st.setView('resources');
  focusKey('r' + uid + ':name');
}
