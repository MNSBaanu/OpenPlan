import { describe, expect, it } from 'vitest';
import OP from '../core';
import { MAX_DECOMPRESSED_PLAN_BYTES, decodePlan, encodePlan } from './share';

describe('share links', () => {
  it('round-trips a normal plan', async () => {
    const p = OP.demo();
    expect(await decodePlan(await encodePlan(p))).toEqual(OP.io.fromJSON(JSON.stringify(p)));
  });

  it('rejects a link that decompresses past the size limit', async () => {
    const p = OP.demo();
    p.name = 'a'.repeat(MAX_DECOMPRESSED_PLAN_BYTES);
    const data = await encodePlan(p);
    await expect(decodePlan(data)).rejects.toThrow(/too large/);
  });
});
