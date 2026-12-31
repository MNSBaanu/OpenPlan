import type { CustomField, Project } from '../types';

/**
 * The custom fields that would be deleted together with values, and how many tasks have one.
 * `left` is the list as it is in the dialog: a field without a name is not saved either.
 */
export function fieldsLosingValues(p: Pick<Project, 'customFields' | 'tasks'>, left: CustomField[]): { id: string; name: string; tasks: number }[] {
  const kept = new Set(left.filter(f => f.name.trim()).map(f => f.id));
  return p.customFields.filter(f => !kept.has(f.id))
    .map(f => ({ id: f.id, name: f.name, tasks: p.tasks.filter(t => (t.custom[f.id] ?? '') !== '').length }))
    .filter(f => f.tasks > 0);
}
