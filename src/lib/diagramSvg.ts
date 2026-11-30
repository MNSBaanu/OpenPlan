import OP from '../core';
import type { Project, Schedule } from '../types';

const C = OP.charts;

export interface NetworkSvgInput {
  p: Project;
  s: Schedule;
  netScope: string;
  netDates: boolean;
  critical: boolean;
}

export interface WbsSvgInput {
  p: Project;
  s: Schedule;
  wbsDepth: number;
}

export function scopeRows({ s, netScope }: Pick<NetworkSvgInput, 's' | 'netScope'>) {
  if (netScope === 'all') return s.rows;
  const r = s.rows.find(x => String(x.task.uid) === String(netScope));
  return r ? r.leaves.map(i => s.rows[i]) : s.rows;
}

export function networkSvgString({ p, s, netScope, netDates, critical }: NetworkSvgInput): string | null {
  if (!s.rows.length) return null;
  const sr = netScope === 'all' ? null : s.rows.find(x => String(x.task.uid) === String(netScope));
  const title = sr ? sr.wbs + ' ' + sr.task.name : p.name + ' — activity network';
  return C.network({ p, s, rows: scopeRows({ s, netScope }), critical, dates: netDates, title }).svg;
}

export function wbsSvgString({ p, s, wbsDepth }: WbsSvgInput): string | null {
  return s.rows.length ? C.wbs({ p, s, depth: wbsDepth }).svg : null;
}

export function orgSvgString(p: Project): string | null {
  const people = p.resources.filter(r => r.kind === 'Work');
  return people.length ? C.org({ p: { resources: people, currency: p.currency } }).svg : null;
}
