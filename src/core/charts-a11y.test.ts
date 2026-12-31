// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import OP from '../core';

describe('Chart accessible labels', () => {
  it('includes dates, duration, people and critical status on Gantt bars and matches tooltip first line', () => {
    const raw = OP.demo();
    const p = OP.io.fromJSON(JSON.stringify(raw));
    const s = OP.schedule(p);
    const { svg } = OP.charts.gantt({
      p,
      s,
      rows: s.rows,
      zoom: 'week',
      critical: true,
      baseline: false,
      table: true,
    });
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
    const bars = [...doc.querySelectorAll('g.gbar')];
    expect(bars.length).toBeGreaterThan(0);

    const row = s.rows.find((r: any) => !r.summary && r.names && r.critical) ?? s.rows.find((r: any) => !r.summary)!;
    const bar = bars.find((el) => el.getAttribute('data-uid') === String(row.task.uid))!;
    const label = bar.getAttribute('aria-label') ?? '';
    const tipFirstLine = (bar.querySelector('title')?.textContent ?? '').split('\n')[0];

    expect(label).toBe(tipFirstLine);
    expect(label).toContain(`${row.id}. ${row.task.name}`);
    expect(label).toContain(' to ');
    if (row.names) {
      expect(label).toContain(row.names);
    }
    if (row.critical) {
      expect(label).toContain('critical');
    }
  });

  it('includes schedule numbers in words on Network Diagram nodes', () => {
    const p = OP.io.fromJSON(JSON.stringify(OP.demo()));
    const s = OP.schedule(p);
    const { svg } = OP.charts.network({ s, rows: s.rows, critical: true });
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
    const nodes = [...doc.querySelectorAll('g.nnode')];
    expect(nodes.length).toBeGreaterThan(0);

    const label = nodes[0].getAttribute('aria-label') ?? '';
    expect(label).toContain('early start ');
    expect(label).toContain('early finish ');
    expect(label).toContain('slack ');
    expect(label).toContain(' days');
  });

  it('escapes HTML special characters in task names inside aria-label and tooltip', () => {
    const raw = OP.demo();
    raw.tasks[1].name = '<b>"x"</b>';
    const p = OP.io.fromJSON(JSON.stringify(raw));
    const s = OP.schedule(p);
    const ganttSvg = OP.charts.gantt({
      p,
      s,
      rows: s.rows,
      zoom: 'week',
      critical: true,
      baseline: false,
      table: true,
    }).svg;
    const networkSvg = OP.charts.network({ s, rows: s.rows, critical: true }).svg;

    for (const svg of [ganttSvg, networkSvg]) {
      expect(svg).not.toContain('<b>"x"</b>');
      expect(svg).toContain('&lt;b&gt;&quot;x&quot;&lt;/b&gt;');
    }
  });

  it('gives both Cost & Budget charts role="img" and descriptive escaped aria-labels', () => {
    const data = [
      { label: 'Jan 26', value: 100, cum: 100 },
      { label: 'Mar 26', value: 450, cum: 550 },
      { label: 'Jun 26', value: 200, cum: 750 },
    ];
    const monthlySvg = OP.charts.costChart({
      data,
      kind: 'monthly',
      p: { currency: 'Rs.', budget: 1000 },
    });
    const monthlyDoc = new DOMParser().parseFromString(monthlySvg, 'image/svg+xml').documentElement;
    expect(monthlyDoc.getAttribute('role')).toBe('img');
    expect(monthlyDoc.getAttribute('aria-label')).toBe(
      'Monthly cost, Jan 26 to Jun 26. Highest: Mar 26, Rs. 450.',
    );

    const cumWithBudget = OP.charts.costChart({
      data,
      kind: 'cumulative',
      p: { currency: 'Rs.', budget: 1000 },
    });
    const cumDoc = new DOMParser().parseFromString(cumWithBudget, 'image/svg+xml').documentElement;
    expect(cumDoc.getAttribute('role')).toBe('img');
    expect(cumDoc.getAttribute('aria-label')).toBe(
      'Cumulative cost, Jan 26 to Jun 26: Rs. 750 in total. Budget: Rs. 1,000.',
    );

    const cumNoBudget = OP.charts.costChart({
      data,
      kind: 'cumulative',
      p: { currency: '<b>$</b>', budget: 0 },
    });
    expect(cumNoBudget).not.toContain('Budget:');
    expect(cumNoBudget).not.toContain('<b>$</b>');
    expect(cumNoBudget).toContain('&lt;b&gt;$&lt;/b&gt;');
  });
});
