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
});
