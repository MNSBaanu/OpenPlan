import { describe, expect, it } from 'vitest';
import OP from '../core';
import type { Project } from '../types';
import type { GridInput } from './grid';
import { findTasks, nextMatch } from './find';

const M = OP.model;

// 1 Plan > 2 Write tests, 3 Review; 4 Build > 5 Test the app; 6 TEST report
function view(patch: Partial<GridInput> = {}): GridInput {
  const p: Project = M.blank();
  ([['Plan', 1], ['Write tests', 2], ['Review', 2], ['Build', 1], ['Test the app', 2], ['TEST report', 1]] as [string, number][])
    .forEach(([name, level]) => p.tasks.push(M.newTask(p, { name, level })));
  return { p, s: OP.schedule(p), filter: 'all', group: 'none', sort: 'id', collapsed: {}, ...patch };
}
const uid = (st: GridInput, id: number) => st.p.tasks[id - 1].uid;
const ids = (st: GridInput, text: string) => findTasks(st, text).map(m => st.p.tasks.findIndex(t => t.uid === m.uid) + 1);

describe('findTasks', () => {
  it('finds part of a name, ignoring case', () => {
    expect(ids(view(), ' test ')).toEqual([2, 5, 6]);
    expect(ids(view(), 'nothing')).toEqual([]);
    expect(ids(view(), '  ')).toEqual([]);
  });

  it('says which collapsed summaries hide a match', () => {
    const st = view();
    st.collapsed = { [uid(st, 4)]: true };
    expect(findTasks(st, 'test').map(m => m.open)).toEqual([[], [String(uid(st, 4))], []]);
  });

  it('follows the filter, and names the collapsed group', () => {
    expect(ids(view({ filter: 'summary' }), 'test')).toEqual([]);
    const st = view({ group: 'status', collapsed: { 'g:Not started': true } });
    expect(findTasks(st, 'review').map(m => m.open)).toEqual([['g:Not started']]);
  });

  it('counts a task once when it is listed under two people', () => {
    const st = view({ group: 'resource' });
    ['Ann', 'Bob'].forEach(name => { const r = M.newResource(st.p, { name }); st.p.resources.push(r); st.p.tasks[2].assignments.push({ res: r.uid, units: 100 }); });
    st.s = OP.schedule(st.p);
    expect(ids(st, 'review')).toEqual([3]);
  });
});

describe('nextMatch', () => {
  const go = (selected: number | null, dir: 1 | -1) => {
    const st = view(), m = nextMatch(st, findTasks(st, 'test'), selected == null ? undefined : uid(st, selected), dir);
    return st.p.tasks.findIndex(t => t.uid === m!.uid) + 1;
  };

  it('goes forwards and backwards from a match, wrapping around', () => {
    expect([go(2, 1), go(5, 1), go(6, 1)]).toEqual([5, 6, 2]);
    expect([go(2, -1), go(5, -1)]).toEqual([6, 2]);
  });

  it('starts from the selected task when it is not a match', () => {
    expect([go(3, 1), go(3, -1), go(1, -1)]).toEqual([5, 2, 6]);
  });

  it('starts from the first or last match when nothing is selected', () => {
    expect([go(null, 1), go(null, -1)]).toEqual([2, 6]);
  });

  it('returns nothing without matches', () => {
    expect(nextMatch(view(), [], undefined, 1)).toBeNull();
  });
});
