import { describe, expect, it } from 'vitest';
import OP from '../core';
import type { Project } from '../types';
import { legendItems, type LegendInput } from './legend';

const M = OP.model, U = OP.util;

function view(tweak?: (p: Project) => void, patch: Partial<LegendInput> = {}): LegendInput {
  const p: Project = M.blank();
  p.start = '2020-01-06';   // long before today
  p.tasks.push(M.newTask(p, { name: 'A', duration: 5 }), M.newTask(p, { name: 'B', duration: 2 }));
  tweak?.(p);
  return { p, s: OP.schedule(p), filter: 'all', group: 'none', sort: 'id', collapsed: {}, zoom: 'month', critical: false, showBaseline: true, ...patch };
}
const ids = (st: LegendInput) => legendItems(st).map(i => i.id);

describe('legendItems', () => {
  it('lists only the marks on a simple chart', () => {
    expect(ids(view())).toEqual(['task']);
  });

  it('follows the switches: critical path, baseline and zoom', () => {
    const based = (p: Project) => { OP.setBaseline(p); };
    expect(ids(view(undefined, { critical: true }))).toEqual(['task', 'critical']);
    expect(ids(view(based))).toContain('baseline');
    expect(ids(view(based, { showBaseline: false }))).not.toContain('baseline');
    expect(ids(view(undefined, { zoom: 'week' }))).toContain('weekend');
  });

  it('lists milestones, links, progress and met and missed deadlines when the plan has them', () => {
    const st = view(p => {
      p.tasks[0].percent = 50; p.tasks[0].deadline = '2020-01-07'; p.tasks[1].deadline = '2020-03-02';
      p.tasks.push(M.newTask(p, { name: 'M', duration: 0, milestone: true, preds: [{ uid: p.tasks[0].uid, type: 'FS', lag: 0 }] }));
    });
    expect(ids(st)).toEqual(['task', 'progress', 'milestone', 'link', 'deadline', 'missed']);
  });

  it('lists the today line and status date only when they are on the chart', () => {
    const st = view(p => { p.start = p.statusDate = U.iso(U.todayDn()); });
    expect(ids(st)).toEqual(expect.arrayContaining(['today', 'status']));
  });

  it('agrees with what the chart draws', () => {
    const marks: Record<string, string> = { critical: 'class="bar c', progress: 'class="prog"', summary: 'class="sum"', milestone: 'class="ms', split: 'class="gsplit"', link: 'class="lnk', baseline: 'class="bl"', deadline: 'class="dl"', missed: 'class="dl miss"', late: ' late"', today: 'class="today"', status: 'class="gstat"', weekend: 'class="wk"' };
    const demo: Project = M.normalize(OP.demo());
    ['day', 'week', 'month', 'quarter'].forEach(zoom => [true, false].forEach(critical => {
      const st: LegendInput = { p: demo, s: OP.schedule(demo), filter: 'all', group: 'none', sort: 'id', collapsed: {}, zoom, critical, showBaseline: true };
      const svg: string = OP.charts.gantt({ p: demo, s: st.s, rows: st.s.rows, zoom, critical, baseline: !!demo.baseline }).svg.replace(/<style>.*?<\/style>/, '');
      const listed = ids(st);
      Object.entries(marks).forEach(([id, mark]) => expect([zoom, id, listed.includes(id as never)]).toEqual([zoom, id, svg.includes(mark)]));
    }));
  });
});
