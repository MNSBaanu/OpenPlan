import type { Project } from '../types';

// Named versions are full copies of a plan kept in this browser, newest first.
export interface Version { id: string; name: string; project: string; at: string; json: string }

const KEY = 'openplan.versions';
export const MAX = 30;

export function listVersions(): Version[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list.filter(v => v && typeof v.json === 'string') : [];
  } catch {
    return [];
  }
}

function store(list: Version[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
    return true;
  } catch {
    return false;
  }
}

// The name for a version saved without one: "Version 4" when "Version 3" is the highest in the list.
export function nextVersionName(list: Version[]): string {
  const numbers = list.map(v => Number(/^Version (\d{1,9})$/.exec(v.name)?.[1] ?? 0));
  return 'Version ' + (Math.max(0, ...numbers) + 1);
}

// Returns an error message when the version could not be saved.
export function saveVersion(name: string, p: Project): string | null {
  const v: Version = { id: Date.now().toString(36), name: name.trim() || 'Version', project: p.name, at: new Date().toISOString(), json: JSON.stringify(p) };
  if (!store([v, ...listVersions()].slice(0, MAX))) {
    return 'Browser storage is full or unavailable. Delete some versions, or save a project file instead.';
  }
  return null;
}

export function deleteVersion(id: string) {
  store(listVersions().filter(v => v.id !== id));
}
