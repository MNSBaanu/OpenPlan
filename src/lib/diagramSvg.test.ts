import { describe, expect, it } from 'vitest';
import OP from '../core';
import { networkSvgString, orgSvgString, scopeRows, wbsSvgString } from './diagramSvg';

const project = () => OP.model.normalize(OP.demo());

describe('diagram SVG inputs', () => {
  it('scopes the network diagram to the leaves of the chosen summary task', () => {
    const p = project(), s = OP.schedule(p);
    const summary = s.rows.find((r: any) => r.summary && r.task.level === 1)!;
    const all = networkSvgString({ p, s, netScope: 'all', netDates: false, critical: true })!;
    const scoped = networkSvgString({ p, s, netScope: String(summary.task.uid), netDates: false, critical: true })!;
    const count = (svg: string) => (svg.match(/class="nnode/g) || []).length;

    expect(scopeRows({ s, netScope: String(summary.task.uid) })).toHaveLength(summary.leaves.length);
    expect(count(scoped)).toBe(summary.leaves.length);
    expect(count(scoped)).toBeLessThan(count(all));
  });

  it('changes the WBS diagram when the displayed depth changes', () => {
    const p = project(), s = OP.schedule(p);
    const shallow = wbsSvgString({ p, s, wbsDepth: 1 })!;
    const full = wbsSvgString({ p, s, wbsDepth: 99 })!;

    expect(shallow).toContain('<svg');
    expect(full).toContain('<svg');
    expect(full).not.toBe(shallow);
  });

  it('uses only the project resources and currency for the team chart', () => {
    const p = project();
    const svg = orgSvgString(p)!;
    const firstPerson = p.resources.find((r: any) => r.kind === 'Work')!;

    expect(svg).toContain('<svg');
    expect(svg).toContain(firstPerson.name);
  });

  it('returns no picture for an empty project', () => {
    const p = OP.model.normalize(OP.model.blank()), s = OP.schedule(p);

    expect(networkSvgString({ p, s, netScope: 'all', netDates: false, critical: true })).toBeNull();
    expect(wbsSvgString({ p, s, wbsDepth: 99 })).toBeNull();
    expect(orgSvgString(p)).toBeNull();
  });
});
