// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import OP from '../core';
import type { Project, Task } from '../types';
import { changeAssignments, linkSelected, setDuration, setUnits, setWork, taskWork, unlinkSelected } from './taskOps';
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
