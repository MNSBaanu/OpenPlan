import { describe, expect, it } from 'vitest';
import OP from '../core';
import type { CustomField, Project, Task } from '../types';
import { fieldsLosingValues } from './customFields';

const owner: CustomField = { id: 'c1', name: 'Owner', type: 'text' }, cost: CustomField = { id: 'c2', name: 'Cost', type: 'number' };
const task = (custom: Task['custom']): Task => ({ ...OP.model.newTask(OP.model.blank()), custom });
const plan = (...custom: Task['custom'][]): Pick<Project, 'customFields' | 'tasks'> => ({ customFields: [owner, cost], tasks: custom.map(task) });

describe('fieldsLosingValues', () => {
  it('counts the tasks that have a value in a removed field', () => {
    expect(fieldsLosingValues(plan({ c1: 'Ana' }, { c1: 'Ben', c2: 5 }, {}), [cost])).toEqual([{ id: 'c1', name: 'Owner', tasks: 2 }]);
  });

  it('does not count empty values, but counts a zero', () => {
    expect(fieldsLosingValues(plan({ c1: '', c2: 0 }), [])).toEqual([{ id: 'c2', name: 'Cost', tasks: 1 }]);
  });

  it('says nothing about fields that stay, are renamed or are new', () => {
    const fields = [{ ...owner, name: 'Lead' }, cost, { id: 'c3', name: '', type: 'text' as const }];
    expect(fieldsLosingValues(plan({ c1: 'Ana', c2: 5 }), fields)).toEqual([]);
  });

  it('includes a field whose name was cleared, because it is not saved', () => {
    expect(fieldsLosingValues(plan({ c1: 'Ana' }), [{ ...owner, name: ' ' }, cost])).toEqual([{ id: 'c1', name: 'Owner', tasks: 1 }]);
  });
});
