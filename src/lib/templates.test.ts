import { describe, expect, it } from 'vitest';
import OP from '../core';
import { fromTemplate, TEMPLATES } from './templates';

describe('fromTemplate', () => {
  it('uses the default start date when none is supplied', () => {
    const t = TEMPLATES[0];
    const p = fromTemplate(t);
    expect(p.name).toBe(t.name);
    expect(p.start).toBe(OP.model.blank().start);
  });

  it('uses the provided start date when supplied', () => {
    const t = TEMPLATES[0];
    const p = fromTemplate(t, '2026-10-15');
    expect(p.name).toBe(t.name);
    expect(p.start).toBe('2026-10-15');
    const s = OP.schedule(p);
    expect(OP.util.iso(s.startDn)).toBe('2026-10-15');
  });
});
