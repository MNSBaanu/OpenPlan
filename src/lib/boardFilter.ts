import type { Resource, Row } from '../types';

export function activeBoardFilter(filter: string, people: Pick<Resource, 'uid'>[]): string {
  if (filter === 'all' || filter === 'unassigned') return filter;
  return people.some(p => String(p.uid) === filter) ? filter : 'all';
}

export function filterBoardTasks(tasks: Row[], filter: string, people: Pick<Resource, 'uid'>[]): Row[] {
  const effective = activeBoardFilter(filter, people);
  if (effective === 'all') return tasks;
  const peopleUids = new Set(people.map(p => p.uid));
  if (effective === 'unassigned') {
    return tasks.filter(r => !r.task.assignments.some(a => peopleUids.has(a.res)));
  }
  const uid = Number(effective);
  return tasks.filter(r => r.task.assignments.some(a => a.res === uid));
}
