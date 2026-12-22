import OP from '../core';
import type { Store } from '../store';
import type { Row } from '../types';
import { gridItems, type GridInput } from './grid';

export type LegendInput = GridInput & Pick<Store, 'zoom' | 'critical' | 'showBaseline'>;
export type LegendMark = 'task' | 'critical' | 'late' | 'progress' | 'summary' | 'milestone' | 'split' | 'link' | 'baseline' | 'deadline' | 'missed' | 'today' | 'status' | 'weekend';

const U = OP.util, C = OP.charts;

const TEXT: Record<LegendMark, [string, string]> = {
  task: ['Task', 'Runs from its start to its finish. People assigned are named after the bar.'],
  critical: ['Critical task', 'Any delay moves the project finish.'],
  late: ['Late task', 'Behind schedule at the status date.'],
  progress: ['Progress', 'The line inside a bar shows how much is complete.'],
  summary: ['Summary task', 'Covers all of its subtasks.'],
  milestone: ['Milestone', 'A date to reach, with no duration.'],
  split: ['Split', 'Work stops here and carries on later.'],
  link: ['Link', 'The arrow points to the task that depends on the other.'],
  baseline: ['Baseline', 'Where the task was when the baseline was saved.'],
  deadline: ['Deadline', 'The date the task should be finished by.'],
  missed: ['Missed deadline', 'The task finishes after its deadline.'],
  today: ['Today', 'Today’s date.'],
  status: ['Status date', 'The date progress is measured at.'],
  weekend: ['Non-working day', 'Weekends and holidays.']
};

// The marks the Gantt chart is showing now, so the legend never explains something that is not there.
export function legendItems(st: LegendInput): { id: LegendMark; label: string; text: string }[] {
  const items = gridItems(st), rows = items.filter((r): r is Row => 'task' in r);
  const leaves = rows.filter(r => !r.summary && !r.milestone), shown = new Set(rows.map(r => r.task.uid));
  const base = st.showBaseline && !!st.p.baseline, late = (r: Row) => base && r.late, critical = (r: Row) => st.critical && r.critical;
  const { start, end } = C.ganttRange(st.s, items, st.zoom), today = U.todayDn();
  const on: Record<LegendMark, boolean> = {
    task: leaves.some(r => !critical(r) && !late(r)),
    critical: rows.some(r => !r.summary && critical(r) && !late(r)),   // a late bar takes the late colour
    late: leaves.some(late),
    progress: rows.some(r => !r.milestone && r.percent > 0),
    summary: rows.some(r => r.summary) || st.group !== 'none',
    milestone: rows.some(r => r.milestone),
    split: leaves.some(r => r.segs?.length > 1),
    link: rows.some(r => r.task.preds.some(l => shown.has(l.uid))),
    baseline: base && rows.some(r => r.base),
    deadline: rows.some(r => r.task.deadline && !r.missedDeadline),
    missed: rows.some(r => r.missedDeadline),
    today: today >= start && today <= end,
    status: !!st.p.statusDate && st.s.statusDn >= start && st.s.statusDn <= end,
    weekend: C.ZOOM[st.zoom] >= C.SHADE_FROM
  };
  return (Object.keys(TEXT) as LegendMark[]).filter(id => on[id]).map(id => ({ id, label: TEXT[id][0], text: TEXT[id][1] }));
}
