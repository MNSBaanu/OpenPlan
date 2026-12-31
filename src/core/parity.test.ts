import { describe, expect, it } from 'vitest';
import OP from './index';
import { RefCalendar, refLevel, refParseDate, refRateOn, refSchedule } from './__test_utils__/referenceEngine';

const M = OP.model;
const U = OP.util;

// Deterministic Mulberry32 PRNG so every run executes the exact same random plans.
function makeRng(seed: number) {
  let s = seed >>> 0;
  return function next() {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function stripCapOn(resStats: Record<string, any>) {
  const out: Record<string, any> = {};
  for (const k of Object.keys(resStats)) {
    const { capOn, ...rest } = resStats[k];
    void capOn;
    out[k] = rest;
  }
  return out;
}

function expectScheduleParity(actual: any, expected: any, label: string) {
  expect(actual.cycle, `${label}: cycle`).toEqual(expected.cycle);
  expect(actual.duration, `${label}: duration`).toBe(expected.duration);
  expect(actual.statusDn, `${label}: statusDn`).toBe(expected.statusDn);
  expect(actual.startDn, `${label}: startDn`).toBe(expected.startDn);
  expect(actual.finishDn, `${label}: finishDn`).toBe(expected.finishDn);
  expect(actual.totalCost, `${label}: totalCost`).toBe(expected.totalCost);
  expect(actual.totalWork, `${label}: totalWork`).toBe(expected.totalWork);
  expect(actual.edges, `${label}: edges`).toEqual(expected.edges);
  expect(actual.ev, `${label}: ev`).toEqual(expected.ev);
  expect(actual.load, `${label}: load`).toEqual(expected.load);
  expect(actual.contrib, `${label}: contrib`).toEqual(expected.contrib);
  expect(actual.dayCost, `${label}: dayCost`).toEqual(expected.dayCost);
  expect(stripCapOn(actual.resStats), `${label}: resStats`).toEqual(stripCapOn(expected.resStats));

  for (const uid of Object.keys(expected.resStats)) {
    for (let d = 0; d < 45; d += 3) {
      expect(actual.resStats[uid].capOn(d), `${label}: capOn(${uid}, ${d})`).toBe(expected.resStats[uid].capOn(d));
    }
  }

  expect(actual.rows.length, `${label}: rows.length`).toBe(expected.rows.length);
  for (let i = 0; i < expected.rows.length; i++) {
    const { task: tExp, ...restExp } = expected.rows[i];
    const { task: tAct, ...restAct } = actual.rows[i];
    expect(restAct, `${label}: row[${i}] (${tExp.name})`).toEqual(restExp);
    expect(tAct, `${label}: row[${i}].task`).toEqual(tExp);
  }
}

interface Profile {
  taskCount: number;
  decimalDurs: boolean;
  dyadicDurs: boolean;
  allowCycles: boolean;
}

function makeRandomProject(seed: number, profile: Profile) {
  const rng = makeRng(seed);
  const p = M.blank();
  p.name = `Parity ${seed}`;

  const workWeeks = [[1, 2, 3, 4, 5], [0, 1, 2, 3, 4], [1, 2, 3, 4, 5, 6], [1, 3, 5]];
  p.workDays = workWeeks[Math.floor(rng() * workWeeks.length)].slice();
  const baseStartDn = U.parseDate('2026-01-05') + Math.floor(rng() * 14);
  p.start = U.iso(baseStartDn);
  p.statusDate = rng() < 0.7 ? U.iso(baseStartDn + 5 + Math.floor(rng() * 40)) : '';
  p.hoursPerDay = rng() < 0.8 ? 8 : (rng() < 0.5 ? 6 : 7.5);

  const holCount = Math.floor(rng() * 6);
  for (let h = 0; h < holCount; h++) p.holidays.push(U.iso(baseStartDn + Math.floor(rng() * 60)));
  if (rng() < 0.2) p.holidays.push('invalid-date');

  const resCount = 1 + Math.floor(rng() * 5);
  for (let r = 0; r < resCount; r++) {
    const kindRoll = rng();
    const kind = kindRoll < 0.75 ? 'Work' : kindRoll < 0.9 ? 'Material' : 'Cost';
    const rates: { from: string; rate: number }[] = [];
    const rateCount = Math.floor(rng() * 6);
    for (let k = 0; k < rateCount; k++) {
      // Deliberately include unsorted, duplicate and malformed rate-table dates.
      if (rng() < 0.1) rates.push({ from: 'not-a-date', rate: 999 });
      else rates.push({ from: U.iso(baseStartDn + Math.floor(rng() * 8) * 5), rate: 10 + Math.floor(rng() * 90) });
    }
    const vacations: string[] = [];
    const vacCount = Math.floor(rng() * 4);
    for (let v = 0; v < vacCount; v++) vacations.push(U.iso(baseStartDn + Math.floor(rng() * 50)));
    p.resources.push(M.newResource(p, {
      name: rng() < 0.05 ? '' : `R${r + 1}`,
      initials: `R${r + 1}`,
      kind,
      maxUnits: rng() < 0.75 ? 100 : (rng() < 0.5 ? 50 : 200),
      rate: 20 + Math.floor(rng() * 50),
      costPerUse: rng() < 0.3 ? 50 : 0,
      rates,
      workDays: rng() < 0.7 ? [1, 2, 3, 4, 5] : workWeeks[Math.floor(rng() * workWeeks.length)].slice(),
      vacations
    }));
  }

  const constraints = ['ASAP', 'ALAP', 'SNET', 'SNLT', 'FNET', 'FNLT', 'MSO', 'MFO'];
  const linkTypes = ['FS', 'SS', 'FF', 'SF'];
  let curLevel = 1;

  for (let i = 0; i < profile.taskCount; i++) {
    if (i === 0) curLevel = 1;
    else {
      const lr = rng();
      if (lr < 0.2 && curLevel < 4) curLevel++;
      else if (lr < 0.4 && curLevel > 1) curLevel--;
    }

    let dur: number;
    if (profile.decimalDurs) {
      const opts = [0, 0.1, 0.25, 0.3, 0.5, 0.7, 1, 1.3, 2, 3.7, 5];
      dur = opts[Math.floor(rng() * opts.length)];
    } else if (profile.dyadicDurs) {
      const opts = [0, 0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4, 6];
      dur = opts[Math.floor(rng() * opts.length)];
    } else {
      dur = rng() < 0.08 ? 0 : (1 + Math.floor(rng() * 6));
    }

    const t = M.newTask(p, {
      name: `T${i + 1}`,
      level: curLevel,
      duration: dur,
      milestone: dur === 0 && rng() < 0.6,
      priority: [100, 300, 500, 500, 700, 900][Math.floor(rng() * 6)],
      fixedCost: rng() < 0.25 ? Math.floor(rng() * 200) : 0,
      percent: rng() < 0.12 ? Math.floor(rng() * 5) * 25 : 0
    });

    if (dur >= 3 && rng() < 0.18) {
      const at1 = profile.decimalDurs ? 0.7 : 1;
      const gap1 = profile.decimalDurs ? 0.3 : (1 + Math.floor(rng() * 3));
      t.splits = [{ at: at1, gap: gap1 }];
      if (dur >= 5 && rng() < 0.3) {
        t.splits.push({ at: 2, gap: 1 });
        t.splits.reverse();
      }
    }

    if (rng() < 0.35) {
      const c = constraints[1 + Math.floor(rng() * (constraints.length - 1))];
      t.constraint = c;
      if (c !== 'ALAP') {
        t.constraintDate = rng() < 0.08 ? 'bad-date' : U.iso(baseStartDn + Math.floor(rng() * 45));
      }
    }
    if (rng() < 0.25) t.deadline = U.iso(baseStartDn + 5 + Math.floor(rng() * 50));
    if (rng() < 0.08) t.actualStart = rng() < 0.15 ? 'bad' : U.iso(baseStartDn + Math.floor(rng() * 15));
    if (rng() < 0.08) t.actualFinish = U.iso(baseStartDn + 5 + Math.floor(rng() * 25));

    const ac = Math.floor(rng() * 3);
    for (let a = 0; a < ac; a++) {
      const res = p.resources[Math.floor(rng() * p.resources.length)];
      let units: number;
      if (res.kind === 'Work') {
        const ur = rng();
        units = ur < 0.5 ? 100 : ur < 0.8 ? 50 : ur < 0.92 ? 25 : 150;
      } else {
        units = 1 + Math.floor(rng() * 20);
      }
      t.assignments.push({ res: res.uid, units });
    }
    if (rng() < 0.05) t.assignments.push({ res: 99999, units: 100 });

    p.tasks.push(t);
  }

  for (let i = 0; i < p.tasks.length; i++) {
    const pc = rng() < 0.7 ? (1 + Math.floor(rng() * 2)) : 0;
    for (let k = 0; k < pc; k++) {
      let fromIdx: number;
      if (profile.allowCycles && rng() < 0.12) {
        fromIdx = Math.floor(rng() * p.tasks.length);
      } else {
        if (i === 0) continue;
        fromIdx = Math.floor(rng() * i);
      }
      if (fromIdx === i) continue;
      const type = linkTypes[Math.floor(rng() * linkTypes.length)];
      let lag = 0;
      if (rng() < 0.35) {
        lag = profile.decimalDurs ? (Math.floor(rng() * 7) - 2) * 0.3 : (Math.floor(rng() * 5) - 1);
      }
      p.tasks[i].preds.push({ uid: p.tasks[fromIdx].uid, type, lag });
    }
  }

  const norm = M.normalize(p);
  if (rng() < 0.4) OP.setBaseline(norm);
  return norm;
}

function assertPlanParity(raw: any, label: string): number {
  const pRef = JSON.parse(JSON.stringify(raw));
  const pOpt = JSON.parse(JSON.stringify(raw));

  expect(OP.schedule(pOpt, { cycleOnly: true }), `${label}: cycleOnly`).toEqual(refSchedule(pRef, { cycleOnly: true }));
  expectScheduleParity(OP.schedule(pOpt), refSchedule(pRef), `${label} pre-level`);

  const lRef = refLevel(pRef);
  const lOpt = OP.level(pOpt);
  expect(lOpt, `${label}: level return`).toEqual(lRef);
  expect(pOpt.tasks.map((t: any) => t.levelDelay), `${label}: levelDelay`).toEqual(pRef.tasks.map((t: any) => t.levelDelay));

  expectScheduleParity(OP.schedule(pOpt), refSchedule(pRef), `${label} post-level`);
  return lRef.moved;
}

describe('scheduler and leveler parity against reference implementation', () => {
  it('matches parseDate on leap years, century years, year limits and malformed strings', () => {
    const sampleYears = [1899, 1900, 1904, 1970, 1999, 2000, 2024, 2026, 2099, 2100, 2149, 2150];
    for (const y of sampleYears) {
      for (let m = 0; m <= 13; m++) {
        for (const d of [0, 1, 15, 28, 29, 30, 31, 32]) {
          const s = `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          expect(U.parseDate(s), s).toBe(refParseDate(s));
        }
      }
    }
    const edgeInputs: unknown[] = [
      '', null, undefined, 0, false, 'abc', '2026-1-5', '2026/01/05', '2026-01-05T12:34:56Z',
      '2026-01-05 extra', ' 2026-01-05', '2026-0a-05', '2026-01-0a', '20a6-01-05',
      '0000-01-01', '9999-12-31', { toString: () => '2026-05-15' }
    ];
    for (const inp of edgeInputs) {
      expect(U.parseDate(inp), String(inp)).toBe(refParseDate(inp));
    }
  });

  it('matches the built-in sample project bit-for-bit', () => {
    assertPlanParity(OP.demo(), 'demo');
  });

  it('matches across 45 random integer plans with holidays, vacations, rate tables, splits, constraints and baselines', () => {
    let moved = 0;
    for (let i = 0; i < 45; i++) {
      const p = makeRandomProject(1001 + i, { taskCount: 22, decimalDurs: false, dyadicDurs: false, allowCycles: false });
      moved += assertPlanParity(p, `integer#${i}`);
      const startDn = U.parseDate(p.start);
      for (const res of p.resources) {
        for (let off = -5; off <= 45; off += 10) {
          expect(M.rateOn(res, startDn + off)).toBe(refRateOn(res, startDn + off));
        }
      }
    }
    expect(moved).toBeGreaterThan(0);
  });

  it('matches across 30 random dyadic fractional plans (incremental fast-path leveling)', () => {
    let moved = 0;
    for (let i = 0; i < 30; i++) {
      const p = makeRandomProject(2001 + i, { taskCount: 22, decimalDurs: false, dyadicDurs: true, allowCycles: false });
      moved += assertPlanParity(p, `dyadic#${i}`);
    }
    expect(moved).toBeGreaterThan(0);
  });

  it('matches across 30 random non-binary decimal plans (exact fallback path)', () => {
    let moved = 0;
    for (let i = 0; i < 30; i++) {
      const p = makeRandomProject(3001 + i, { taskCount: 20, decimalDurs: true, dyadicDurs: false, allowCycles: false });
      moved += assertPlanParity(p, `decimal#${i}`);
    }
    expect(moved).toBeGreaterThan(0);
  });

  it('matches across 30 random plans containing dependency loops', () => {
    let cyclicCount = 0;
    for (let i = 0; i < 30; i++) {
      const p = makeRandomProject(4001 + i, { taskCount: 18, decimalDurs: false, dyadicDurs: true, allowCycles: true });
      if (refSchedule(p, { cycleOnly: true }).cycle.length > 0) cyclicCount++;
      assertPlanParity(p, `cyclic#${i}`);
    }
    expect(cyclicCount).toBeGreaterThan(0);
  });

  it('matches across 10 larger multi-phase plans with heavy resource contention', () => {
    let moved = 0;
    for (let i = 0; i < 10; i++) {
      const p = makeRandomProject(5001 + i, { taskCount: 45, decimalDurs: false, dyadicDurs: false, allowCycles: false });
      moved += assertPlanParity(p, `large#${i}`);
    }
    expect(moved).toBeGreaterThan(0);
  });

  it('matches targeted edge cases (deadline clamping, actualFinish span changes, malformed actualStart ALAP, IEEE-754 boundaries, unnormalized inputs)', () => {
    // 1. Dynamic deadline clamping mid-pass as projEF extends.
    const pDeadline = M.blank();
    pDeadline.start = '2026-01-05';
    const bob = M.newResource(pDeadline, { name: 'Bob', kind: 'Work', maxUnits: 100, rate: 80 });
    pDeadline.resources.push(bob);
    const startDn = U.parseDate(pDeadline.start);
    for (let i = 0; i < 20; i++) {
      pDeadline.tasks.push(M.newTask(pDeadline, {
        name: `Par${i}`,
        duration: 2 + (i % 3),
        priority: 500,
        deadline: i % 2 === 0 ? U.iso(startDn + 4 + i * 2) : '',
        assignments: [{ res: bob.uid, units: 100 }]
      }));
    }
    assertPlanParity(M.normalize(pDeadline), 'deadline-clamping');

    // 2. Unstarted task with actualFinish whose span changes mid-leveling + ALAP chain.
    const pSpan = M.blank();
    pSpan.start = '2026-01-05';
    const ann = M.newResource(pSpan, { name: 'Ann', kind: 'Work', maxUnits: 100, rate: 50 });
    pSpan.resources.push(ann);
    const t1 = M.newTask(pSpan, { name: 'FixedEarly', duration: 3, priority: 900, assignments: [{ res: ann.uid, units: 100 }] });
    const t2 = M.newTask(pSpan, { name: 'Pred', duration: 3, priority: 500, assignments: [{ res: ann.uid, units: 100 }] });
    const t3 = M.newTask(pSpan, { name: 'HasActualFinish', duration: 2, actualFinish: '2026-01-14', preds: [{ uid: t2.uid, type: 'FS', lag: 0 }], assignments: [{ res: ann.uid, units: 100 }] });
    const t4 = M.newTask(pSpan, { name: 'AlapPred', duration: 2, constraint: 'ALAP', preds: [{ uid: t1.uid, type: 'FS', lag: 0 }], assignments: [{ res: ann.uid, units: 100 }] });
    const t5 = M.newTask(pSpan, { name: 'AlapTask', duration: 2, constraint: 'ALAP', preds: [{ uid: t4.uid, type: 'FS', lag: 0 }], assignments: [{ res: ann.uid, units: 100 }] });
    pSpan.tasks.push(t1, t2, t3, t4, t5);
    assertPlanParity(M.normalize(pSpan), 'sp2-changed');

    // 3. ALAP task with malformed actualStart (both conflict and SS-successor cases).
    for (const mode of ['conflict', 'ss'] as const) {
      const pm = M.blank();
      pm.start = '2026-01-05';
      const rA = M.newResource(pm, { name: 'Ann', kind: 'Work', maxUnits: 100 });
      const rB = M.newResource(pm, { name: 'Bob', kind: 'Work', maxUnits: 100 });
      pm.resources.push(rA, rB);
      const blocker = M.newTask(pm, { name: 'Blocker', duration: 3, priority: 900, assignments: [{ res: rA.uid, units: 100 }] });
      const pred = M.newTask(pm, { name: 'Pred', duration: 3, priority: 500, assignments: [{ res: rA.uid, units: 100 }] });
      const weirdAlap = M.newTask(pm, { name: 'WeirdAlap', duration: 2, constraint: 'ALAP', actualStart: 'bad', preds: [{ uid: pred.uid, type: 'FS', lag: 0 }], assignments: [{ res: rB.uid, units: 100 }] });
      const fourth = mode === 'conflict'
        ? M.newTask(pm, { name: 'BobAtDay6', duration: 2, constraint: 'SNET', constraintDate: '2026-01-13', assignments: [{ res: rB.uid, units: 100 }] })
        : M.newTask(pm, { name: 'Succ', duration: 2, preds: [{ uid: weirdAlap.uid, type: 'SS', lag: 0 }], assignments: [{ res: rB.uid, units: 100 }] });
      pm.tasks.push(blocker, pred, weirdAlap, fourth);
      assertPlanParity(M.normalize(pm), `malformed-actualStart-alap-${mode}`);
    }

    // 4. Non-dyadic ALAP task crossing IEEE-754 exponent boundary.
    const pf = M.blank();
    pf.start = '2026-01-05';
    const rF = M.newResource(pf, { name: 'Ann', kind: 'Work', maxUnits: 22517999, vacations: ['2026-01-08'] });
    pf.resources.push(rF);
    pf.tasks.push(
      M.newTask(pf, { name: 'Anchor', duration: 8 }),
      M.newTask(pf, { name: 'Block', duration: 6, constraint: 'SNET', constraintDate: '2026-01-08', priority: 900, assignments: [{ res: rF.uid, units: 22517999 }] }),
      M.newTask(pf, { name: 'AlapFrac', duration: 0.1, constraint: 'ALAP', assignments: [{ res: rF.uid, units: 22517999 }] })
    );
    assertPlanParity(M.normalize(pf), 'ieee754-alap');

    // 5. Unnormalized inputs: string workDays on Calendar vs resource, negative/NaN maxUnits, custom kind.
    const dn0 = U.parseDate('2026-01-05');
    const cRef = new RefCalendar(dn0, [], ['1', '2', '3', '4', '5']);
    const cOpt = new OP.Calendar(dn0, [], ['1', '2', '3', '4', '5']);
    for (let d = 0; d < 15; d++) expect(cOpt.date(d)).toBe(cRef.date(d));

    const pu = M.blank();
    pu.start = '2026-01-05';
    const rStr = M.newResource(pu, { name: 'StrDays', kind: 'Work', maxUnits: 100, workDays: ['1', 2, 3, 4, 5] });
    const rNeg = M.newResource(pu, { name: 'Neg', kind: 'Work', maxUnits: -10 });
    const rNan = M.newResource(pu, { name: 'NaNCap', kind: 'Work', maxUnits: NaN });
    const rUnk = M.newResource(pu, { name: 'Custom', kind: 'CustomKind', maxUnits: 100, rate: 25 });
    pu.resources.push(rStr, rNeg, rNan, rUnk);
    pu.tasks.push(
      M.newTask(pu, { name: 'U1', duration: 2, assignments: [{ res: rStr.uid, units: 100 }, { res: rNeg.uid, units: 0 }, { res: rNan.uid, units: 100 }, { res: rUnk.uid, units: 100 }] }),
      M.newTask(pu, { name: 'U2', duration: 2, assignments: [{ res: rUnk.uid, units: 100 }] })
    );
    const uRef = JSON.parse(JSON.stringify(pu));
    const uOpt = JSON.parse(JSON.stringify(pu));
    uRef.resources[2].maxUnits = NaN;
    uOpt.resources[2].maxUnits = NaN;
    expectScheduleParity(OP.schedule(uOpt), refSchedule(uRef), 'unnormalized pre-level');
    expect(OP.level(uOpt)).toEqual(refLevel(uRef));
    expectScheduleParity(OP.schedule(uOpt), refSchedule(uRef), 'unnormalized post-level');
  });
});
