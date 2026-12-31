// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import OP from '../core';
import type { Project, Task } from '../types';
import { addLink, addResource, changeAssignments, clearBaseline, clearLeveling, createRecurring, deleteSelected, duplicateBlocks, duplicateSelected, indent, levelAll, linkSelected, markPercent, move, recurringDates, setBaseline, setDuration, setFinish, setPercent, setPreds, setStart, setUnits, setWork, taskWork, unlinkSelected, updateAsScheduled } from './taskOps';
import { S } from '../store';

const M = OP.model;

type Fields = Partial<Task> & Record<string, unknown>;

// One task (8 hours per day) with the given work resources assigned at the given units (100 = full time).
function plan(task: Fields, people: Record<string, number> = {}, tweak?: (p: Project) => void) {
  const p: Project = M.blank();
  tweak?.(p);
  const t: Task = M.newTask(p, { name: 'A', duration: 4, ...task });
  p.tasks.push(t);
  Object.entries(people).forEach(([name, units]) => assign(p, t, name, units));
  return { p, t };
}

function assign(p: Project, t: Task, name: string, units: number, kind = 'Work') {
  const r = M.newResource(p, { name, kind });
  p.resources.push(r);
  t.assignments.push({ res: r.uid, units });
}

const units = (t: Task) => t.assignments.map(a => a.units);

describe('taskWork', () => {
  it('is units x hours per day x duration, and 0 for a milestone', () => {
    const { p, t } = plan({ duration: 3 }, { Ann: 100, Bob: 50 });
    expect(taskWork(p, t)).toBe(36);
    t.milestone = true;
    expect(taskWork(p, t)).toBe(0);
  });

  it('follows the project hours per day', () => {
    const { p, t } = plan({ duration: 2 }, { Ann: 100 }, q => { q.hoursPerDay = 6; });
    expect(taskWork(p, t)).toBe(12);
  });
});

describe('setDuration', () => {
  it('Fixed Work: scales the units of work resources and keeps the work', () => {
    const { p, t } = plan({ type: 'FixedWork', duration: 4 }, { Ann: 100 });
    setDuration(p, t, 2);
    expect(t.duration).toBe(2);
    expect(units(t)).toEqual([200]);
    expect(taskWork(p, t)).toBe(32);
  });

  it('Fixed Units: keeps the units, so the work changes', () => {
    const { p, t } = plan({ type: 'FixedUnits', duration: 4 }, { Ann: 100 });
    setDuration(p, t, 2);
    expect(units(t)).toEqual([100]);
    expect(taskWork(p, t)).toBe(16);
  });

  it('Fixed Duration: keeps the units, so the work changes', () => {
    const { p, t } = plan({ type: 'FixedDuration', duration: 4 }, { Ann: 100 });
    setDuration(p, t, 2);
    expect(units(t)).toEqual([100]);
    expect(taskWork(p, t)).toBe(16);
  });

  it('never scales material resources', () => {
    const { p, t } = plan({ type: 'FixedWork', duration: 4 }, { Ann: 100 });
    assign(p, t, 'Bricks', 10, 'Material');
    setDuration(p, t, 2);
    expect(units(t)).toEqual([200, 10]);
  });

  it('a duration of 0 makes the task a milestone', () => {
    const { p, t } = plan({ duration: 4 }, { Ann: 100 });
    setDuration(p, t, 0);
    expect(t.milestone).toBe(true);
    setDuration(p, t, 1);
    expect(t.milestone).toBe(false);
  });
});

describe('setWork', () => {
  it('Fixed Duration: changes the units, not the duration', () => {
    const { p, t } = plan({ type: 'FixedDuration', duration: 4 }, { Ann: 100 });
    expect(setWork(p, t, 16)).toBe('');
    expect(t.duration).toBe(4);
    expect(units(t)).toEqual([50]);
    expect(taskWork(p, t)).toBe(16);
  });

  it('Fixed Units and Fixed Work: changes the duration, not the units', () => {
    for (const type of ['FixedUnits', 'FixedWork'] as const) {
      const { p, t } = plan({ type, duration: 4 }, { Ann: 50 });
      expect(setWork(p, t, 12)).toBe('');
      expect(t.duration).toBe(3);
      expect(units(t)).toEqual([50]);
    }
  });

  it('with no one assigned, returns the message and changes nothing', () => {
    const { p, t } = plan({ type: 'FixedDuration', duration: 4 });
    assign(p, t, 'Bricks', 10, 'Material');
    const before = JSON.stringify(t);
    expect(setWork(p, t, 16)).toBe('Assign a person to this task before entering work.');
    expect(JSON.stringify(t)).toBe(before);
  });
});

describe('changeAssignments', () => {
  it('effort driven: adding a second person halves the duration and keeps the work', () => {
    const { p, t } = plan({ type: 'FixedUnits', effortDriven: true, duration: 4 }, { Ann: 100 });
    changeAssignments(p, t, () => assign(p, t, 'Bob', 100));
    expect(t.duration).toBe(2);
    expect(taskWork(p, t)).toBe(32);
  });

  it('effort driven, Fixed Duration: adding a person lowers everyone\'s units instead', () => {
    const { p, t } = plan({ type: 'FixedDuration', effortDriven: true, duration: 4 }, { Ann: 100 });
    changeAssignments(p, t, () => assign(p, t, 'Bob', 100));
    expect(t.duration).toBe(4);
    expect(units(t)).toEqual([50, 50]);
    expect(taskWork(p, t)).toBe(32);
  });

  it('not effort driven: adding a person keeps the duration and adds work', () => {
    const { p, t } = plan({ type: 'FixedUnits', effortDriven: false, duration: 4 }, { Ann: 100 });
    changeAssignments(p, t, () => assign(p, t, 'Bob', 100));
    expect(t.duration).toBe(4);
    expect(taskWork(p, t)).toBe(64);
  });

  it('the first person on an empty task does not change the duration', () => {
    const { p, t } = plan({ type: 'FixedUnits', effortDriven: true, duration: 4 });
    changeAssignments(p, t, () => assign(p, t, 'Ann', 100));
    expect(t.duration).toBe(4);
  });

  it('adding a material does not change the duration or the units', () => {
    const { p, t } = plan({ type: 'FixedUnits', effortDriven: true, duration: 4 }, { Ann: 100 });
    changeAssignments(p, t, () => assign(p, t, 'Bricks', 10, 'Material'));
    expect(t.duration).toBe(4);
    expect(units(t)).toEqual([100, 10]);
  });
});

describe('setUnits', () => {
  it('Fixed Work: more units shorten the task and keep the work', () => {
    const { p, t } = plan({ type: 'FixedWork', duration: 4 }, { Ann: 100 });
    setUnits(p, t, 0, 200);
    expect(t.duration).toBe(2);
    expect(taskWork(p, t)).toBe(32);
  });

  it('Fixed Units: keeps the duration', () => {
    const { p, t } = plan({ type: 'FixedUnits', duration: 4 }, { Ann: 100 });
    setUnits(p, t, 0, 200);
    expect(t.duration).toBe(4);
    expect(units(t)).toEqual([200]);
  });

  it('Fixed Work: changing a material quantity keeps the duration', () => {
    const { p, t } = plan({ type: 'FixedWork', duration: 4 }, { Ann: 100 });
    assign(p, t, 'Bricks', 10, 'Material');
    setUnits(p, t, 1, 40);
    expect(t.duration).toBe(4);
    expect(units(t)).toEqual([100, 40]);
  });
});

// Opens a plan with these [name, level] tasks in the app's store and returns their uids.
function openPlan(rows: [string, number][], tweak?: (p: Project) => void) {
  const p: Project = M.blank();
  rows.forEach(([name, level]) => p.tasks.push(M.newTask(p, { name, level, duration: 2 })));
  tweak?.(p);
  S().replaceProject(p);
  return S().p.tasks.map(t => t.uid);
}
const task = (uid: number) => S().p.tasks.find(t => t.uid === uid)!;

describe('linkSelected and unlinkSelected', () => {
  it('links the selected tasks in order, and unlinks them again', () => {
    const [a, b, c] = openPlan([['A', 1], ['B', 1], ['C', 1]]);
    S().select([a, b, c]);
    linkSelected();
    expect(task(b).preds).toEqual([{ uid: a, type: 'FS', lag: 0 }]);
    expect(task(c).preds).toEqual([{ uid: b, type: 'FS', lag: 0 }]);
    unlinkSelected();
    expect([a, b, c].flatMap(u => task(u).preds)).toEqual([]);
    S().undoAct();
    expect(task(b).preds).toHaveLength(1);
  });

  it('asks for two tasks when only one is selected', () => {
    const [a] = openPlan([['A', 1], ['B', 1]]);
    S().select([a]);
    linkSelected();
    expect(S().toastMsg?.text).toMatch(/two or more/);
  });
});

describe('recurringDates', () => {
  // A Monday to Friday calendar.
  const dates = (first: string, count: number, every: number, unit: string, holidays: string[] = []) => {
    const day = OP.util.parseDate(first), cal = new OP.Calendar(day, holidays, [1, 2, 3, 4, 5]);
    return recurringDates(cal, day, count, every, unit).map(dn => OP.util.iso(dn));
  };

  it('every 2 weeks, 4 times', () => {
    expect(dates('2026-03-02', 4, 2, 'week')).toEqual(['2026-03-02', '2026-03-16', '2026-03-30', '2026-04-13']);
  });

  it('every working day skips weekends and holidays', () => {
    expect(dates('2026-03-05', 4, 1, 'day', ['2026-03-09'])).toEqual(['2026-03-05', '2026-03-06', '2026-03-10', '2026-03-11']);
  });

  it('every month from the 31st uses the last day of shorter months', () => {
    expect(dates('2026-01-31', 4, 1, 'month')).toEqual(['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
    expect(dates('2028-01-31', 2, 1, 'month')).toEqual(['2028-01-31', '2028-02-29']);
  });

  it('every 3 months across a year end', () => {
    expect(dates('2026-08-31', 4, 3, 'month')).toEqual(['2026-08-31', '2026-11-30', '2027-02-28', '2027-05-31']);
  });
});

describe('createRecurring', () => {
  it('adds a summary with one numbered subtask per occurrence, each pinned to its date', () => {
    openPlan([['A', 1]]);
    createRecurring({ name: 'Review', duration: 0, first: OP.util.parseDate('2026-03-02'), count: 2, every: 1, unit: 'week' });
    expect(S().p.tasks.slice(1).map(t => [t.name, t.level, t.milestone, t.constraint, t.constraintDate])).toEqual([
      ['Review', 1, false, 'ASAP', ''],
      ['Review 1', 2, true, 'SNET', '2026-03-02'],
      ['Review 2', 2, true, 'SNET', '2026-03-09']
    ]);
  });
});

describe('addResource', () => {
  it('does not make a new person report to a material when it is the first resource', () => {
    openPlan([['A', 1]], q => { q.resources.push(M.newResource(q, { name: 'Paint', kind: 'Material' })); });
    addResource();
    const added = S().p.resources[S().p.resources.length - 1];
    expect(added.kind).toBe('Work');
    expect(added.reportsTo).toBeNull();
  });
});

describe('duplicating tasks', () => {
  const outline = () => S().p.tasks.map(t => t.name + t.level);

  it('copies a summary with its subtasks; inside links point to the copies, outside links stay', () => {
    const [before, , a, b] = openPlan([['Before', 1], ['Floor', 1], ['A', 2], ['B', 2], ['After', 1]], p => {
      p.tasks[2].preds = [{ uid: p.tasks[0].uid, type: 'FS', lag: 0 }];
      p.tasks[3].preds = [{ uid: p.tasks[2].uid, type: 'SS', lag: 1 }];
      p.tasks[4].preds = [{ uid: p.tasks[3].uid, type: 'FS', lag: 0 }];
    });
    S().select([S().p.tasks[1].uid, a]);
    duplicateSelected();
    expect(outline()).toEqual(['Before1', 'Floor1', 'A2', 'B2', 'Floor1', 'A2', 'B2', 'After1']);
    const [floor2, a2, b2, after] = S().p.tasks.slice(4);
    expect(new Set(S().p.tasks.map(t => t.uid)).size).toBe(8);
    expect(a2.preds).toEqual([{ uid: before, type: 'FS', lag: 0 }]);
    expect(b2.preds).toEqual([{ uid: a2.uid, type: 'SS', lag: 1 }]);
    expect(task(b).preds[0].uid).toBe(a);
    expect(after.preds.map(l => l.uid)).toEqual([b]);
    expect(S().sel).toEqual([floor2.uid, a2.uid, b2.uid]);
    S().undoAct();
    expect(outline()).toEqual(['Before1', 'Floor1', 'A2', 'B2', 'After1']);
  });

  it('does not copy progress, actual dates, comments or the baseline', () => {
    const [a] = openPlan([['A', 1]], p => {
      Object.assign(p.tasks[0], { percent: 100, actualStart: '2026-03-02', actualFinish: '2026-03-03', deadline: '2026-04-01', comments: [{ id: 'c1', by: 'Ann', at: '', text: 'Hi' }] });
      OP.setBaseline(p);
    });
    S().select([a]);
    duplicateSelected();
    expect(S().p.tasks[1]).toMatchObject({ name: 'A', duration: 2, deadline: '2026-04-01', percent: 0, actualStart: '', actualFinish: '', comments: [] });
    expect(S().s.rows[1].base).toBeNull();
    expect(task(a).percent).toBe(100);
  });

  it('puts copies from different levels beside the last one, without changing the parents', () => {
    openPlan([['P', 1], ['Child', 2], ['Q', 1]]);
    const p: Project = OP.util.clone(S().p);
    duplicateBlocks(p, [1, 2]);
    expect(p.tasks.map(t => t.name + t.level)).toEqual(['P1', 'Child2', 'Q1', 'Child1', 'Q1']);
  });

  it('refuses a copy that would create a dependency loop', () => {
    // X waits for summary Q, so a copy of A (which waits for X) cannot go inside Q.
    const [, a, , q1] = openPlan([['P', 1], ['A', 2], ['Q', 1], ['Q1', 2], ['X', 1]], p => {
      p.tasks[1].preds = [{ uid: p.tasks[4].uid, type: 'FS', lag: 0 }];
      p.tasks[4].preds = [{ uid: p.tasks[2].uid, type: 'FS', lag: 0 }];
    });
    S().select([a, q1]);
    duplicateSelected();
    expect(S().p.tasks).toHaveLength(5);
    expect(S().toastMsg?.text).toMatch(/loop/);
  });
});

describe('setPercent and markPercent', () => {
  const row = (uid: number) => S().s.rows.find((r: any) => r.task.uid === uid)!;

  it('setPercent sets actualStart and actualFinish as progress moves through 50%, 100%, 50%, and 0%', () => {
    const [a] = openPlan([['A', 1]]);
    const start = OP.util.iso(row(a).startDn);
    const finish = OP.util.iso(row(a).finishDn);

    setPercent(a, 50);
    expect(task(a)).toMatchObject({ percent: 50, actualStart: start, actualFinish: '' });

    setPercent(a, 100);
    expect(task(a)).toMatchObject({ percent: 100, actualStart: start, actualFinish: finish });

    setPercent(a, 50);
    expect(task(a)).toMatchObject({ percent: 50, actualStart: start, actualFinish: '' });

    setPercent(a, 0);
    expect(task(a)).toMatchObject({ percent: 0, actualStart: '', actualFinish: '' });
  });

  it('setPercent preserves an existing actualStart and ignores unknown uids', () => {
    const [a] = openPlan([['A', 1]], p => {
      p.tasks[0].actualStart = '2026-01-05';
    });
    const finish = OP.util.iso(row(a).finishDn);

    setPercent(a, 100);
    expect(task(a)).toMatchObject({ percent: 100, actualStart: '2026-01-05', actualFinish: finish });

    setPercent(999999, 50);
    expect(task(a).percent).toBe(100);
  });

  it('markPercent updates multiple non-summary tasks in one undo step and skips summaries', () => {
    const [sum, a, b] = openPlan([['Summary', 1], ['A', 2], ['B', 2]]);
    const aStart = OP.util.iso(row(a).startDn);
    const aFinish = OP.util.iso(row(a).finishDn);
    const bStart = OP.util.iso(row(b).startDn);
    const bFinish = OP.util.iso(row(b).finishDn);

    S().select([sum, a, b]);
    markPercent(100);
    expect(task(a)).toMatchObject({ percent: 100, actualStart: aStart, actualFinish: aFinish });
    expect(task(b)).toMatchObject({ percent: 100, actualStart: bStart, actualFinish: bFinish });
    expect(task(sum).actualStart).toBe('');
    expect(task(sum).actualFinish).toBe('');

    S().undoAct();
    expect(task(a)).toMatchObject({ percent: 0, actualStart: '', actualFinish: '' });
    expect(task(b)).toMatchObject({ percent: 0, actualStart: '', actualFinish: '' });
  });

  it('markPercent shows a toast when only a summary task is selected', () => {
    const [sum] = openPlan([['Summary', 1], ['A', 2]]);
    S().select([sum]);
    markPercent(50);
    expect(S().toastMsg?.text).toMatch(/Select tasks first/);
    expect(task(sum).percent).toBe(0);
  });
});

describe('indent and move', () => {
  const outline = () => S().p.tasks.map(t => [t.name, t.level]);

  it('indents a task under the one above, refuses the first task, and caps depth to one level deeper', () => {
    const [a, b] = openPlan([['A', 1], ['B', 1]]);

    S().select([a]);
    indent(1);
    expect(outline()).toEqual([['A', 1], ['B', 1]]);

    S().select([b]);
    indent(1);
    expect(outline()).toEqual([['A', 1], ['B', 2]]);

    indent(1);
    expect(outline()).toEqual([['A', 1], ['B', 2]]);
  });

  it('indents and outdents a summary together with its subtasks, and leaves level-1 outdent unchanged', () => {
    const [, b] = openPlan([['A', 1], ['B', 1], ['B1', 2]]);

    S().select([b]);
    indent(1);
    expect(outline()).toEqual([['A', 1], ['B', 2], ['B1', 3]]);

    indent(-1);
    expect(outline()).toEqual([['A', 1], ['B', 1], ['B1', 2]]);

    indent(-1);
    expect(outline()).toEqual([['A', 1], ['B', 1], ['B1', 2]]);
  });

  it('moves a summary with its subtasks past the next sibling summary and back', () => {
    const [s1] = openPlan([['S1', 1], ['A', 2], ['S2', 1], ['B', 2]]);

    S().select([s1]);
    move(1);
    expect(outline()).toEqual([['S2', 1], ['B', 2], ['S1', 1], ['A', 2]]);

    move(-1);
    expect(outline()).toEqual([['S1', 1], ['A', 2], ['S2', 1], ['B', 2]]);
  });

  it('stops at plan boundaries and keeps subtasks inside their summary', () => {
    const [s1, a, s2, b] = openPlan([['S1', 1], ['A', 2], ['S2', 1], ['B', 2]]);

    S().select([s1]);
    move(-1);
    expect(outline()).toEqual([['S1', 1], ['A', 2], ['S2', 1], ['B', 2]]);

    S().select([s2]);
    move(1);
    expect(outline()).toEqual([['S1', 1], ['A', 2], ['S2', 1], ['B', 2]]);

    S().select([a]);
    move(1);
    expect(outline()).toEqual([['S1', 1], ['A', 2], ['S2', 1], ['B', 2]]);

    S().select([b]);
    move(-1);
    expect(outline()).toEqual([['S1', 1], ['A', 2], ['S2', 1], ['B', 2]]);
  });

  it('shows a toast and moves nothing when two separate tasks are selected', () => {
    const [a, , c] = openPlan([['A', 1], ['B', 1], ['C', 1]]);

    S().select([a, c]);
    move(1);
    expect(outline()).toEqual([['A', 1], ['B', 1], ['C', 1]]);
    expect(S().toastMsg?.text).toMatch(/Select one task/);
  });
});

describe('updateAsScheduled', () => {
  // Fixed Mon-Fri schedule starting Mon 2026-03-02 with status date Mon 2026-03-09 (finishIndex = 6):
  // A: 0..4 (2026-03-02..2026-03-05) -> 100%
  // B: 4..8 (2026-03-06..2026-03-11) -> 50%
  // C: 8..12 (2026-03-12..2026-03-17) -> 0%
  function openDatedPlan(extra?: (p: Project) => void) {
    return openPlan([['A', 1], ['B', 1], ['C', 1]], p => {
      p.start = '2026-03-02';
      p.statusDate = '2026-03-09';
      p.workDays = [1, 2, 3, 4, 5];
      p.holidays = [];
      p.tasks.forEach(t => { t.duration = 4; });
      p.tasks[1].preds = [{ uid: p.tasks[0].uid, type: 'FS', lag: 0 }];
      p.tasks[2].preds = [{ uid: p.tasks[1].uid, type: 'FS', lag: 0 }];
      extra?.(p);
    });
  }

  it('sets 100% with both dates for past tasks, 50% with actualStart for in-progress, and 0% for future tasks', () => {
    const [a, b, c] = openDatedPlan();
    updateAsScheduled();
    expect(task(a)).toMatchObject({ percent: 100, actualStart: '2026-03-02', actualFinish: '2026-03-05' });
    expect(task(b)).toMatchObject({ percent: 50, actualStart: '2026-03-06', actualFinish: '' });
    expect(task(c)).toMatchObject({ percent: 0, actualStart: '', actualFinish: '' });
  });

  it('keeps progress for a task that is already further than planned', () => {
    const [a, b, c] = openDatedPlan(p => {
      p.tasks[1].percent = 80;
      p.tasks[1].actualStart = '2026-03-06';
    });
    updateAsScheduled();
    expect(task(a).percent).toBe(100);
    expect(task(b)).toMatchObject({ percent: 80, actualStart: '2026-03-06', actualFinish: '' });
    expect(task(c).percent).toBe(0);
  });

  it('restores previous progress when pressed a second time', () => {
    const [a, b, c] = openDatedPlan(p => {
      p.tasks[1].percent = 20;
      p.tasks[1].actualStart = '2026-03-06';
    });
    updateAsScheduled();
    expect(task(a).percent).toBe(100);
    expect(task(b).percent).toBe(50);

    updateAsScheduled();
    expect(task(a)).toMatchObject({ percent: 0, actualStart: '', actualFinish: '' });
    expect(task(b)).toMatchObject({ percent: 20, actualStart: '2026-03-06', actualFinish: '' });
    expect(task(c)).toMatchObject({ percent: 0, actualStart: '', actualFinish: '' });
    expect((S().p as any).onTrackMarks).toBeUndefined();
  });

  it('does not revert progress when a marked task was changed manually in between', () => {
    const [a, b] = openDatedPlan();
    updateAsScheduled();
    expect(task(b).percent).toBe(50);

    setPercent(b, 75);
    updateAsScheduled();
    expect(task(a).percent).toBe(100);
    expect(task(b).percent).toBe(75);
  });

  it('uses the singular in the toast for one task', () => {
    openPlan([['A', 1]], p => {
      p.start = '2026-03-02';
      p.statusDate = '2026-03-09';
      p.workDays = [1, 2, 3, 4, 5];
      p.holidays = [];
      p.tasks.forEach(t => { t.duration = 4; });
    });
    updateAsScheduled();
    expect(S().toastMsg?.text).toMatch(/^Updated 1 task to /);
  });

  it('shows a toast when nothing needs to be updated', () => {
    openDatedPlan(p => {
      p.tasks[0].percent = 100;
      p.tasks[1].percent = 60;
    });
    updateAsScheduled();
    expect(S().toastMsg?.text).toMatch(/Nothing to update/);
  });
});

describe('typing a start or finish date', () => {
  // The project starts on Monday 5 January 2026 and works Monday to Friday.
  const day = (iso: string) => OP.util.parseDate(iso);
  function open(fields: Fields = {}, tweak?: (p: Project) => void) {
    const { p, t } = plan(fields, {}, q => { q.start = '2026-01-05'; q.holidays = []; });
    tweak?.(p);
    S().replaceProject(M.normalize(p));
    S().setUI({ dialog: null });
    return t.uid;
  }
  const row = (uid: number) => S().s.rows.find((r: any) => r.task.uid === uid)!;
  const dates = (uid: number) => [OP.util.iso(row(uid).startDn), OP.util.iso(row(uid).finishDn)];
  const link = (type: string) => (p: Project) => {
    const before = M.newTask(p, { name: 'Before', duration: 5 });
    p.tasks[0].preds.push({ uid: before.uid, type: type as 'FS', lag: 0 });
    p.tasks.push(before);
  };

  it('a start is kept as "start no earlier than" and the duration stays', () => {
    const a = open();
    expect(setStart(a, day('2026-01-14'))).toBe(true);
    expect(row(a).task).toMatchObject({ constraint: 'SNET', constraintDate: '2026-01-14', duration: 4 });
    expect(dates(a)).toEqual(['2026-01-14', '2026-01-19']);
  });

  it('a start on a day off becomes the next working day', () => {
    const a = open();
    setStart(a, day('2026-01-10'));
    expect(dates(a)[0]).toBe('2026-01-12');
  });

  it('refuses a start before the project starts, or after the task has finished', () => {
    const a = open();
    expect(setStart(a, day('2026-01-02'))).toBe(false);
    expect(row(a).task.constraint).toBe('ASAP');
    const b = open({ actualStart: '2026-01-05', actualFinish: '2026-01-08', percent: 100 });
    expect(setStart(b, day('2026-01-12'))).toBe(false);
    expect(row(b).task.actualStart).toBe('2026-01-05');
  });

  it('moves the actual start of a task that has started', () => {
    const a = open({ actualStart: '2026-01-05', percent: 10 });
    setStart(a, day('2026-01-07'));
    expect(row(a).task).toMatchObject({ actualStart: '2026-01-07', constraint: 'ASAP' });
  });

  it('asks before it replaces another constraint', () => {
    const a = open({ constraint: 'ALAP' });
    setStart(a, day('2026-01-14'));
    expect(row(a).task.constraint).toBe('ALAP');
    S().dialog!.props!.onOk();
    expect(row(a).task).toMatchObject({ constraint: 'SNET', constraintDate: '2026-01-14' });
  });

  it('names the Command key in the undo hint on a Mac', () => {
    const a = open();
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel');
    setFinish(a, day('2026-01-14'));
    expect(S().toastMsg?.text).toMatch(/⌘\+Z undoes it/);
    vi.restoreAllMocks();
  });

  it('a finish changes the duration and leaves the start alone', () => {
    const a = open();
    expect(setFinish(a, day('2026-01-14'))).toBe(true);
    expect(row(a).task).toMatchObject({ duration: 8, constraint: 'ASAP' });
    expect(dates(a)).toEqual(['2026-01-05', '2026-01-14']);
    setFinish(a, day('2026-01-05'));
    expect(row(a).task.duration).toBe(1);
  });

  it('a finish on a day off becomes the working day before it', () => {
    const a = open();
    setFinish(a, day('2026-01-11'));
    expect(dates(a)[1]).toBe('2026-01-09');
  });

  it('a finish allows for the break in a split task', () => {
    const a = open({ splits: [{ at: 2, gap: 3 }] });
    expect(dates(a)[1]).toBe('2026-01-13');
    expect(setFinish(a, day('2026-01-15'))).toBe(true);
    expect(row(a).task.duration).toBe(6);
    expect(dates(a)[1]).toBe('2026-01-15');
  });

  it('refuses a finish before the start', () => {
    const a = open({ constraint: 'SNET', constraintDate: '2026-01-14' });
    expect(setFinish(a, day('2026-01-12'))).toBe(false);
    expect(row(a).task.duration).toBe(4);
  });

  it('refuses a finish that a link or constraint decides, and changes nothing', () => {
    for (const a of [open({ constraint: 'FNET', constraintDate: '2026-01-20' }), open({ duration: 2 }, link('FF'))]) {
      const before = JSON.stringify(S().p);
      expect(setFinish(a, day('2026-01-08'))).toBe(false);
      expect(JSON.stringify(S().p)).toBe(before);
    }
  });

  it('moves a fixed finish or an actual finish instead of changing the duration', () => {
    const a = open({ constraint: 'MFO', constraintDate: '2026-01-16' });
    expect(setFinish(a, day('2026-01-20'))).toBe(true);
    expect(row(a).task).toMatchObject({ constraintDate: '2026-01-20', duration: 4 });
    expect(dates(a)[1]).toBe('2026-01-20');
    const b = open({ actualStart: '2026-01-05', actualFinish: '2026-01-08', percent: 100 });
    expect(setFinish(b, day('2026-01-09'))).toBe(true);
    expect(row(b).task).toMatchObject({ actualFinish: '2026-01-09', duration: 4 });
  });

  it('either date moves a milestone, which stays a milestone', () => {
    const a = open({ duration: 0, milestone: true });
    setFinish(a, day('2026-01-14'));
    expect(row(a).task).toMatchObject({ milestone: true, duration: 0, constraintDate: '2026-01-14' });
  });

  it('does not change a summary task', () => {
    const { p } = plan({ name: 'Phase' }, {}, q => { q.start = '2026-01-05'; });
    p.tasks.push(M.newTask(p, { name: 'Step', level: 2, duration: 2 }));
    S().replaceProject(M.normalize(p));
    const sum = S().p.tasks[0].uid;
    expect([setStart(sum, day('2026-01-14')), setFinish(sum, day('2026-01-14'))]).toEqual([false, false]);
  });
});

describe('deleteSelected', () => {
  beforeEach(() => S().setUI({ dialog: null }));

  it('deletes a single task without subtasks at once', () => {
    const [a, b] = openPlan([['A', 1], ['B', 1]]);
    S().select([a]);
    deleteSelected();
    expect(S().p.tasks.map(t => t.uid)).toEqual([b]);
    expect(S().dialog).toBeNull();
  });

  it('asks first for a summary task, then deletes it with its subtasks', () => {
    const [sum, a, b] = openPlan([['Summary', 1], ['A', 2], ['B', 2]]);
    S().select([sum]);
    deleteSelected();
    expect(S().p.tasks.map(t => t.uid)).toEqual([sum, a, b]);
    expect(S().dialog!.props!.message).toMatch(/3 tasks/);
    S().dialog!.props!.onOk();
    expect(S().p.tasks).toEqual([]);
  });

  it('removes the deleted task from other tasks as a predecessor', () => {
    const [a, b] = openPlan([['A', 1], ['B', 1]]);
    expect(addLink(a, b)).toBe(true);
    S().select([a]);
    deleteSelected();
    expect(task(b).preds).toEqual([]);
  });

  it('does nothing when nothing is selected', () => {
    openPlan([['A', 1], ['B', 1]]);
    const before = JSON.stringify(S().p);
    S().select([]);
    deleteSelected();
    expect(JSON.stringify(S().p)).toBe(before);
    expect(S().dialog).toBeNull();
  });
});

describe('addLink', () => {
  it('adds a finish-to-start link without lag', () => {
    const [a, b] = openPlan([['A', 1], ['B', 1]]);
    expect(addLink(a, b)).toBe(true);
    expect(task(b).preds).toEqual([{ uid: a, type: 'FS', lag: 0 }]);
  });

  it('refuses a link that makes a loop and leaves the plan unchanged', () => {
    const [a, b] = openPlan([['A', 1], ['B', 1]]);
    addLink(a, b);
    const before = JSON.stringify(S().p);
    expect(addLink(b, a)).toBe(false);
    expect(JSON.stringify(S().p)).toBe(before);
    expect(S().toastMsg?.text).toMatch(/loop/);
  });

  it('does not add the same link twice', () => {
    const [a, b] = openPlan([['A', 1], ['B', 1]]);
    addLink(a, b);
    expect(addLink(a, b)).toBe(false);
    expect(task(b).preds).toHaveLength(1);
  });
});

describe('setPreds', () => {
  it('reads the link type and lag from the text', () => {
    const [a, b] = openPlan([['A', 1], ['B', 1]]);
    expect(setPreds(b, '1SS+2d')).toBe(true);
    expect(task(b).preds).toEqual([{ uid: a, type: 'SS', lag: 2 }]);
  });

  it('reports a task that does not exist and leaves the plan valid', () => {
    const [a, b] = openPlan([['A', 1], ['B', 1]]);
    const before = JSON.stringify(S().p);
    expect(setPreds(b, '99')).toBe(false);
    expect(JSON.stringify(S().p)).toBe(before);
    expect(S().toastMsg?.text).toMatch(/99/);
    expect(task(a).preds).toEqual([]);
  });

  it('removes all links for empty text', () => {
    const [a, b] = openPlan([['A', 1], ['B', 1]]);
    addLink(a, b);
    expect(task(b).preds).toHaveLength(1);
    expect(setPreds(b, '')).toBe(true);
    expect(task(b).preds).toEqual([]);
  });
});

describe('setBaseline', () => {
  it('saves a baseline at once when there is none, turns a Draft plan into Baselined, and shows the baseline', () => {
    const [a] = openPlan([['A', 1]]);
    expect(S().p.baseline).toBeNull();
    S().setUI({ showBaseline: false });

    setBaseline();

    expect(S().p.baseline).not.toBeNull();
    expect(S().p.baseline!.tasks[a]).toMatchObject({ duration: 2 });
    expect(S().p.status).toBe('Baselined');
    expect(S().showBaseline).toBe(true);
    expect(S().toastMsg?.text).toMatch(/Baseline saved/);
    expect(S().dialog).toBeNull();
  });

  it('leaves another status, such as Approved, unchanged', () => {
    openPlan([['A', 1]], p => { p.status = 'Approved'; });
    setBaseline();
    expect(S().p.baseline).not.toBeNull();
    expect(S().p.status).toBe('Approved');
  });

  it('asks first when a baseline already exists, and keeps the old baseline until the answer', () => {
    const [a] = openPlan([['A', 1]]);
    setBaseline();
    // The plan changed after the first baseline: the old snapshot still says duration 2.
    S().commit(p => { p.tasks.find(t => t.uid === a)!.duration = 5; });

    const before = JSON.stringify(S().p.baseline);
    setBaseline();
    expect(S().dialog!.props!.message).toMatch(/Replace the existing baseline/);
    expect(JSON.stringify(S().p.baseline)).toBe(before);
    expect(S().p.baseline!.tasks[a].duration).toBe(2);

    S().dialog!.props!.onOk();
    expect(S().p.baseline!.tasks[a].duration).toBe(5);
    expect(S().p.status).toBe('Baselined');
  });
});

describe('clearBaseline', () => {
  it('asks first, and removes the baseline after the answer', () => {
    openPlan([['A', 1]], p => { OP.setBaseline(p); });
    expect(S().p.baseline).not.toBeNull();

    clearBaseline();
    expect(S().dialog!.props!.message).toMatch(/Clear the baseline/);
    expect(S().p.baseline).not.toBeNull();

    S().dialog!.props!.onOk();
    expect(S().p.baseline).toBeNull();
  });

  it('asks first and leaves a plan without a baseline without one', () => {
    openPlan([['A', 1]]);
    clearBaseline();
    expect(S().dialog).not.toBeNull();
    S().dialog!.props!.onOk();
    expect(S().p.baseline).toBeNull();
  });
});

describe('levelAll and clearLeveling', () => {
  const row = (uid: number) => S().s.rows.find((r: any) => r.task.uid === uid)!;

  // Two tasks at the same time for one person at 100%.
  function openConflict(names = ['A', 'B']) {
    return openPlan(names.map(n => [n, 1] as [string, number]), p => {
      const r = M.newResource(p, { name: 'Ann', kind: 'Work' });
      p.resources.push(r);
      p.tasks.forEach(t => t.assignments.push({ res: r.uid, units: 100 }));
    });
  }

  it('delays one of two tasks at the same time for one person at 100%, and says how many moved', () => {
    const [a, b] = openConflict();
    levelAll();
    expect(task(a).levelDelay).toBe(0);
    expect(task(b).levelDelay).toBe(2);
    expect(row(b).startDn).toBeGreaterThan(row(a).startDn);
    expect(S().toastMsg?.text).toBe('Leveled — delayed 1 task');
  });

  it('delays two of three tasks at the same time for one person, and counts them', () => {
    const [a, b, c] = openConflict(['A', 'B', 'C']);
    levelAll();
    expect(task(a).levelDelay).toBe(0);
    expect(task(b).levelDelay).toBe(2);
    expect(task(c).levelDelay).toBe(4);
    expect(S().toastMsg?.text).toBe('Leveled — delayed 2 tasks');
  });

  it('changes nothing and says so when there is no conflict', () => {
    const [a, b] = openPlan([['A', 1], ['B', 1]], p => {
      const ann = M.newResource(p, { name: 'Ann', kind: 'Work' });
      const bob = M.newResource(p, { name: 'Bob', kind: 'Work' });
      p.resources.push(ann, bob);
      p.tasks[0].assignments.push({ res: ann.uid, units: 100 });
      p.tasks[1].assignments.push({ res: bob.uid, units: 100 });
    });
    const before = JSON.stringify(S().p.tasks.map(t => [t.uid, t.levelDelay]));
    levelAll();
    expect(S().toastMsg?.text).toBe('No overallocations to level.');
    expect(JSON.stringify(S().p.tasks.map(t => [t.uid, t.levelDelay]))).toBe(before);
    expect(row(a).startDn).toBe(row(b).startDn);
  });

  it('clearLeveling sets every delay back to 0', () => {
    const [a, b] = openConflict();
    levelAll();
    expect(task(b).levelDelay).toBe(2);
    expect(row(b).startDn).toBeGreaterThan(row(a).startDn);

    clearLeveling();
    expect(S().p.tasks.map(t => t.levelDelay)).toEqual([0, 0]);
    expect(row(b).startDn).toBe(row(a).startDn);
  });
});
