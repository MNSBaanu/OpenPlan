import { describe, expect, it } from 'vitest';
import type { Row } from '../types';
import { activeBoardFilter, filterBoardTasks } from './boardFilter';

function fakeRow(uid: number, assignedRes: number[]): Row {
  return {
    task: {
      uid,
      name: 'T' + uid,
      assignments: assignedRes.map(res => ({ res, units: 100 }))
    }
  } as unknown as Row;
}

describe('boardFilter', () => {
  const people = [{ uid: 1 }, { uid: 2 }];
  const tasks = [
    fakeRow(10, [1]),
    fakeRow(11, [1, 2]),
    fakeRow(12, [2]),
    fakeRow(13, []),
    fakeRow(14, [99]) // e.g. Material/Cost resource, not Work
  ];

  it('returns all tasks when filter is all', () => {
    expect(filterBoardTasks(tasks, 'all', people).map(r => r.task.uid)).toEqual([10, 11, 12, 13, 14]);
  });

  it('filters to one person and includes shared tasks', () => {
    expect(filterBoardTasks(tasks, '1', people).map(r => r.task.uid)).toEqual([10, 11]);
    expect(filterBoardTasks(tasks, '2', people).map(r => r.task.uid)).toEqual([11, 12]);
  });

  it('shows tasks with no Work resource assigned for unassigned', () => {
    expect(filterBoardTasks(tasks, 'unassigned', people).map(r => r.task.uid)).toEqual([13, 14]);
  });

  it('falls back to all when the selected person is removed', () => {
    expect(activeBoardFilter('2', [{ uid: 1 }])).toBe('all');
    expect(filterBoardTasks(tasks, '2', [{ uid: 1 }]).map(r => r.task.uid)).toEqual([10, 11, 12, 13, 14]);
  });
});
