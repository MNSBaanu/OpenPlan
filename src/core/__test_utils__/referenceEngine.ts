/*
 * Test-only reference implementation of the pre-optimization OpenPlan scheduler
 * and serial resource leveler (simple O(N^2) CPM + full-reschedule leveling).
 *
 * Kept strictly under __test_utils__ so it is never bundled into production builds
 * and serves as an independent executable oracle for parity tests.
 */

const MIN_YEAR = 1900;
const MAX_YEAR = 2149;
const DEFAULT_WEEK = [1, 2, 3, 4, 5];
const CONSTRAINTS: Record<string, string> = {
  ASAP: 'As soon as possible',
  ALAP: 'As late as possible',
  SNET: 'Start no earlier than',
  SNLT: 'Start no later than',
  FNET: 'Finish no earlier than',
  FNLT: 'Finish no later than',
  MSO: 'Must start on',
  MFO: 'Must finish on'
};

function toDate(dn: number): Date {
  return new Date(dn * 864e5);
}

function iso(dn: number): string {
  return toDate(dn).toISOString().slice(0, 10);
}

function weekday(dn: number): number {
  return ((dn + 4) % 7 + 7) % 7;
}

function todayDn(): number {
  const n = new Date();
  return Math.round(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5);
}

function num(v: unknown, dp?: number): string {
  return (+(v as number) || 0).toLocaleString(undefined, { maximumFractionDigits: dp == null ? 1 : dp });
}

export function refParseDate(s: unknown): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec((s || '') as string);
  if (!m || +m[1] < MIN_YEAR || +m[1] > MAX_YEAR) return null;
  const dn = Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5);
  return iso(dn) === m[1] + '-' + m[2] + '-' + m[3] ? dn : null;
}

export class RefCalendar {
  first: number;
  days: number[];
  isWorking: (dn: number) => boolean;

  constructor(startDn: number, holidays?: unknown[], workDays?: unknown[]) {
    const hol: Record<number, boolean> = {};
    const wd: Record<string, boolean> = {};
    const list = workDays && workDays.length ? workDays : DEFAULT_WEEK;
    list.forEach((d: unknown) => { wd[String(d)] = true; });
    (holidays || []).forEach((h: unknown) => {
      const d = refParseDate(h);
      if (d != null) hol[d] = true;
    });
    this.isWorking = (dn: number) => !!wd[String(weekday(dn))] && !hol[dn];
    let first = startDn;
    let guard = 0;
    while (!this.isWorking(first) && guard++ < 3660) first++;
    this.first = first;
    this.days = [first];
  }

  date(n: number): number {
    n = Math.max(0, Math.floor(n));
    while (this.days.length <= n) {
      let d = this.days[this.days.length - 1] + 1;
      while (!this.isWorking(d)) d++;
      this.days.push(d);
    }
    return this.days[n];
  }

  indexOf(dn: number): number {
    if (dn <= this.first) return 0;
    let hi = 1;
    while (this.date(hi) < dn) hi *= 2;
    let lo = 0;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (this.days[mid] < dn) lo = mid + 1; else hi = mid;
    }
    return lo;
  }

  finishIndex(dn: number): number {
    return this.indexOf(dn + 1);
  }
}

export function refRateOn(res: any, dn: number): number {
  let rate = +res.rate || 0;
  let latest: number | null = null;
  (res.rates || []).forEach((e: any) => {
    const from = refParseDate(e.from);
    if (from != null && from <= dn && (latest == null || from >= latest)) {
      latest = from;
      rate = +e.rate || 0;
    }
  });
  return rate;
}

export function refSchedule(p: any, opts?: { cycleOnly?: boolean }): any {
  const tasks: any[] = p.tasks;
  const n = tasks.length;
  const cal = new RefCalendar(refParseDate(p.start) || todayDn(), p.holidays, p.workDays);
  const hpd = +p.hoursPerDay || 8;
  const idx: Record<number, number> = {};
  tasks.forEach((t: any, i: number) => { idx[t.uid] = i; });
  const resByUid: Record<number, any> = {};
  p.resources.forEach((r: any) => { resByUid[r.uid] = r; });
  const startIdx = (s: string) => { const d = refParseDate(s); return d == null ? null : cal.indexOf(d); };
  const finishIdx = (s: string) => { const d = refParseDate(s); return d == null ? null : cal.finishIndex(d); };

  // Outline structure
  const rows: any[] = tasks.map((t: any, i: number) => ({
    task: t, i, id: i + 1, summary: i + 1 < n && tasks[i + 1].level > t.level,
    parent: -1, children: [] as number[], wbs: '', leaves: [] as number[]
  }));
  const stack: number[] = [];
  const counters: number[] = [];
  rows.forEach((r: any) => {
    const lv = r.task.level;
    while (stack.length && tasks[stack[stack.length - 1]].level >= lv) stack.pop();
    r.parent = stack.length ? stack[stack.length - 1] : -1;
    if (r.parent >= 0) rows[r.parent].children.push(r.i);
    counters.length = lv;
    counters[lv - 1] = (counters[lv - 1] || 0) + 1;
    r.wbs = counters.slice(0, lv).join('.');
    stack.push(r.i);
  });
  for (let i = n - 1; i >= 0; i--) {
    const r0 = rows[i];
    if (!r0.summary) r0.leaves = [i];
    else r0.children.forEach((c: number) => { r0.leaves = r0.leaves.concat(rows[c].leaves); });
  }
  const isAncestor = (a: number, b: number) => {
    for (let q = rows[b].parent; q >= 0; q = rows[q].parent) if (q === a) return true;
    return false;
  };
  const dur = (i: number) => (tasks[i].milestone ? 0 : Math.max(0, +tasks[i].duration || 0));
  const gaps = (i: number) => {
    const d = dur(i);
    return (tasks[i].splits || []).reduce((a: number, s: any) => a + (s.at > 0 && s.at < d ? Math.max(0, +s.gap || 0) : 0), 0);
  };
  const span = (i: number) => dur(i) + gaps(i);

  // Expand links on summary tasks into leaf-to-leaf edges.
  const edges: { from: number; to: number; type: string; lag: number }[] = [];
  const seen: Record<string, boolean> = {};
  rows.forEach((r: any) => {
    r.task.preds.forEach((l: any) => {
      const pi = idx[l.uid];
      if (pi == null || pi === r.i || isAncestor(pi, r.i) || isAncestor(r.i, pi)) return;
      rows[pi].leaves.forEach((a: number) => {
        r.leaves.forEach((b: number) => {
          const key = a + '>' + b + l.type + l.lag;
          if (a === b || seen[key]) return;
          seen[key] = true;
          edges.push({ from: a, to: b, type: l.type, lag: +l.lag || 0 });
        });
      });
    });
  });

  const leaves: number[] = rows.filter((r: any) => !r.summary).map((r: any) => r.i);
  const preds: Record<number, typeof edges> = {};
  const succs: Record<number, typeof edges> = {};
  const indeg: Record<number, number> = {};
  leaves.forEach((i: number) => { preds[i] = []; succs[i] = []; indeg[i] = 0; });
  edges.forEach((e) => { preds[e.to].push(e); succs[e.from].push(e); indeg[e.to]++; });

  // Topological order (Kahn)
  const order: number[] = [];
  const queue = leaves.filter((i: number) => indeg[i] === 0);
  while (queue.length) {
    const v = queue.shift()!;
    order.push(v);
    succs[v].forEach((e) => { if (--indeg[e.to] === 0) queue.push(e.to); });
  }
  const stuck = leaves.filter((i: number) => indeg[i] > 0);
  const cyclic: Record<number, boolean> = {};
  stuck.forEach((i: number) => { cyclic[i] = true; order.push(i); });

  let pruned = true;
  const onLoop: Record<number, boolean> = {};
  stuck.forEach((i: number) => { onLoop[i] = true; });
  while (pruned) {
    pruned = false;
    stuck.forEach((i: number) => {
      if (onLoop[i] && !succs[i].some((e) => onLoop[e.to])) { onLoop[i] = false; pruned = true; }
    });
  }
  const cycle = stuck.filter((i: number) => onLoop[i]);
  if (opts && opts.cycleOnly) return { cycle: cycle.map((i: number) => i + 1) };

  const ES: Record<number, number> = {};
  const EF: Record<number, number> = {};
  const conflict: Record<number, string> = {};

  const linkStart = (e: { from: number; type: string; lag: number }, sp: number) => {
    if (e.type === 'FS') return EF[e.from] + e.lag;
    if (e.type === 'SS') return ES[e.from] + e.lag;
    if (e.type === 'FF') return EF[e.from] + e.lag - sp;
    return ES[e.from] + e.lag - sp;
  };

  // Forward pass
  order.forEach((i: number) => {
    const t = tasks[i];
    const sp = span(i);
    let es = 0;
    let cd: number | null;
    preds[i].forEach((e) => {
      if (cyclic[i] && cyclic[e.from]) return;
      if (ES[e.from] == null) return;
      es = Math.max(es, linkStart(e, sp));
    });
    const fromLinks = es;
    if (t.constraintDate) {
      if (t.constraint === 'SNET' && (cd = startIdx(t.constraintDate)) != null) es = Math.max(es, cd);
      if (t.constraint === 'FNET' && (cd = finishIdx(t.constraintDate)) != null) es = Math.max(es, cd - sp);
      if (t.constraint === 'MSO' && (cd = startIdx(t.constraintDate)) != null) es = cd;
      if (t.constraint === 'MFO' && (cd = finishIdx(t.constraintDate)) != null) es = cd - sp;
    }
    if (es < fromLinks - 1e-9) conflict[i] = 'The ' + CONSTRAINTS[t.constraint] + ' date is earlier than its predecessors allow';
    es = Math.max(0, es) + (t.constraint === 'ALAP' ? 0 : +t.levelDelay || 0);
    if (t.actualStart && (cd = startIdx(t.actualStart)) != null) es = cd;
    ES[i] = es;
    EF[i] = es + sp;
    if (t.actualFinish && (cd = finishIdx(t.actualFinish)) != null) EF[i] = Math.max(es + (sp ? 1 : 0), cd);
  });

  let projEF = 0;
  leaves.forEach((i: number) => { if (EF[i] > projEF) projEF = EF[i]; });

  // Backward pass
  const LS: Record<number, number> = {};
  const LF: Record<number, number> = {};
  for (let k = order.length - 1; k >= 0; k--) {
    const li = order[k];
    const t2 = tasks[li];
    const sp2 = EF[li] - ES[li];
    let lf = projEF;
    let cd2: number | null;
    succs[li].forEach((e) => {
      if (LS[e.to] == null) return;
      let c: number;
      if (e.type === 'FS') c = LS[e.to] - e.lag;
      else if (e.type === 'SS') c = LS[e.to] - e.lag + sp2;
      else if (e.type === 'FF') c = LF[e.to] - e.lag;
      else c = LF[e.to] - e.lag + sp2;
      if (c < lf) lf = c;
    });
    if (t2.constraintDate) {
      if ((t2.constraint === 'SNLT' || t2.constraint === 'MSO') && (cd2 = startIdx(t2.constraintDate)) != null) lf = Math.min(lf, cd2 + sp2);
      if ((t2.constraint === 'FNLT' || t2.constraint === 'MFO') && (cd2 = finishIdx(t2.constraintDate)) != null) lf = Math.min(lf, cd2);
    }
    if (t2.deadline && (cd2 = finishIdx(t2.deadline)) != null) lf = Math.min(lf, cd2);
    LF[li] = lf;
    LS[li] = lf - sp2;
  }

  // ALAP pass
  const ES0: Record<number, number> = {};
  leaves.forEach((i: number) => { ES0[i] = ES[i]; });
  for (let a = order.length - 1; a >= 0; a--) {
    const ai = order[a];
    if (tasks[ai].constraint !== 'ALAP' || tasks[ai].actualStart || cyclic[ai]) continue;
    const asp = EF[ai] - ES[ai];
    let limit = projEF;
    succs[ai].forEach((e) => {
      let c: number;
      if (e.type === 'FS') c = ES[e.to] - e.lag;
      else if (e.type === 'SS') c = ES[e.to] - e.lag + asp;
      else if (e.type === 'FF') c = EF[e.to] - e.lag;
      else c = EF[e.to] - e.lag + asp;
      limit = Math.min(limit, c);
    });
    limit -= +tasks[ai].levelDelay || 0;
    if (limit > EF[ai]) { EF[ai] = limit; ES[ai] = limit - asp; }
  }

  // Free slack
  const FS: Record<number, number> = {};
  leaves.forEach((i: number) => {
    let fs = projEF - EF[i];
    succs[i].forEach((e) => {
      let c: number;
      if (e.type === 'FS') c = ES[e.to] - e.lag - EF[i];
      else if (e.type === 'SS') c = ES[e.to] - e.lag - ES[i];
      else if (e.type === 'FF') c = EF[e.to] - e.lag - EF[i];
      else c = EF[e.to] - e.lag - ES[i];
      fs = Math.min(fs, c);
    });
    FS[i] = Math.max(0, fs);
  });

  const segments = (i: number): [number, number][] => {
    const d = dur(i);
    const es = ES[i];
    if (tasks[i].actualFinish || !d) return [[es, es + Math.max(EF[i] - es, 0)]];
    const out: [number, number][] = [];
    let o = 0;
    let cur = es;
    (tasks[i].splits || [])
      .filter((s: any) => s.at > 0 && s.at < d)
      .sort((x: any, y: any) => x.at - y.at)
      .forEach((s: any) => {
        out.push([cur, cur + (s.at - o)]);
        cur += (s.at - o) + (+s.gap || 0);
        o = s.at;
      });
    out.push([cur, cur + d - o]);
    return out;
  };

  // Resource loading and cost
  const status = refParseDate(p.statusDate) || todayDn();
  const statusIdx = cal.finishIndex(status);
  const load: Record<number, Record<number, number>> = {};
  const contrib: Record<number, Record<number, number[]>> = {};
  const agg: Record<number, { work: number; cost: number; qty: number }> = {};
  const dayCost: Record<number, number> = {};
  p.resources.forEach((res: any) => {
    load[res.uid] = {};
    contrib[res.uid] = {};
    agg[res.uid] = { work: 0, cost: 0, qty: 0 };
  });
  const addDayCost = (day: number, v: number) => { dayCost[day] = (dayCost[day] || 0) + v; };
  const base = p.baseline && p.baseline.tasks || null;

  rows.forEach((r: any) => {
    const t = r.task;
    r.es = ES[r.i]; r.ef = EF[r.i]; r.ls = LS[r.i]; r.lf = LF[r.i]; r.freeSlack = FS[r.i]; r.esEarly = ES0[r.i];
    r.cost = 0; r.work = 0; r.cyclic = !!cyclic[r.i]; r.conflict = conflict[r.i] || '';
    r.material = {};
    if (r.summary) return;
    r.segs = segments(r.i);
    const d = dur(r.i);
    let flat = +t.fixedCost || 0;
    t.assignments.forEach((as: any) => {
      const res = resByUid[as.res];
      const ag = agg[as.res];
      if (!res) return;
      if (res.kind === 'Cost') { flat += +as.units || 0; ag.cost += +as.units || 0; return; }
      let once = +res.costPerUse || 0;
      if (res.kind === 'Material') {
        once += (+as.units || 0) * (+res.rate || 0);
        ag.qty += +as.units || 0;
        r.material[res.uid] = (r.material[res.uid] || 0) + (+as.units || 0);
      }
      flat += once;
      ag.cost += once;
      if (res.kind === 'Material') return;
      const perDay = as.units / 100 * hpd;
      r.work += perDay * d;
      ag.work += perDay * d;
      r.segs.forEach((sg: [number, number]) => {
        for (let day = Math.floor(sg[0]); day < Math.ceil(sg[1]); day++) {
          const frac = Math.min(sg[1], day + 1) - Math.max(sg[0], day);
          if (frac <= 0) continue;
          load[res.uid][day] = (load[res.uid][day] || 0) + as.units * frac;
          (contrib[res.uid][day] = contrib[res.uid][day] || []).push(r.i);
          const c = perDay * frac * refRateOn(res, cal.date(day));
          r.cost += c;
          ag.cost += c;
          addDayCost(day, c);
        }
      });
    });
    r.cost += flat;
    const worked = r.segs.reduce((a: number, sg: [number, number]) => a + Math.max(0, sg[1] - sg[0]), 0);
    if (flat && !worked) addDayCost(Math.floor(r.es), flat);
    else if (flat) r.segs.forEach((sg: [number, number]) => {
      for (let day = Math.floor(sg[0]); day < Math.ceil(sg[1]); day++) {
        const frac = Math.min(sg[1], day + 1) - Math.max(sg[0], day);
        if (frac > 0) addDayCost(day, flat * frac / worked);
      }
    });
    const pct = Math.max(0, Math.min(100, +t.percent || 0)) / 100;
    r.actualCost = r.cost * pct;
    r.actualWork = r.work * pct;
    const sp = r.ef - r.es;
    const expected = sp > 0 ? Math.max(0, Math.min(1, (statusIdx - r.es) / sp)) : (statusIdx >= r.es ? 1 : 0);
    r.late = !!(p.statusDate || base) && pct < expected - 1e-9;
    const b = base && base[t.uid];
    if (b) {
      const bes = startIdx(b.start)!;
      const bef = b.duration ? finishIdx(b.finish)! : bes;
      const bsp = bef - bes;
      r.bcws = b.cost * (bsp > 0 ? Math.max(0, Math.min(1, (statusIdx - bes) / bsp)) : (statusIdx >= bes ? 1 : 0));
      r.bcwp = b.cost * pct;
    } else { r.bcws = 0; r.bcwp = 0; }
    r.acwp = r.actualCost;
  });

  // Summary rollups
  for (let s = n - 1; s >= 0; s--) {
    const sr = rows[s];
    if (!sr.summary) continue;
    sr.es = Infinity; sr.ef = -Infinity; sr.ls = Infinity; sr.lf = -Infinity;
    sr.actualCost = 0; sr.actualWork = 0; sr.bcws = 0; sr.bcwp = 0; sr.acwp = 0; sr.late = false;
    sr.cost = +sr.task.fixedCost || 0;
    sr.children.forEach((c: number) => {
      const cr = rows[c];
      sr.es = Math.min(sr.es, cr.es); sr.ef = Math.max(sr.ef, cr.ef);
      sr.ls = Math.min(sr.ls, cr.ls); sr.lf = Math.max(sr.lf, cr.lf);
      sr.cost += cr.cost; sr.work += cr.work; sr.actualCost += cr.actualCost; sr.actualWork += cr.actualWork;
      sr.bcws += cr.bcws; sr.bcwp += cr.bcwp; sr.acwp += cr.acwp;
      sr.late = sr.late || cr.late;
    });
    sr.freeSlack = 0;
  }

  const summaryPercent = (r: any) => {
    let tot = 0;
    let done = 0;
    r.leaves.forEach((l: number) => { const d = dur(l) || 0; tot += d; done += d * (+tasks[l].percent || 0) / 100; });
    return tot ? Math.round(done / tot * 100) : 0;
  };

  let totalCost = 0;
  let totalWork = 0;
  rows.forEach((r: any) => {
    const t = r.task;
    r.duration = r.summary ? r.ef - r.es : dur(r.i);
    r.slack = r.summary ? Math.min.apply(null, r.leaves.map((l: number) => LS[l] - ES[l])) : r.ls - r.es;
    r.critical = r.slack <= 1e-9;
    r.milestone = !r.summary && r.duration === 0;
    r.startDn = r.milestone && r.es > 0 ? cal.date(Math.ceil(r.es) - 1) : cal.date(r.es);
    r.finishDn = r.ef - r.es > 0 ? cal.date(Math.ceil(r.ef) - 1) : r.startDn;
    r.percent = r.summary ? summaryPercent(r) : +t.percent || 0;
    if (!r.summary) { totalCost += r.cost; totalWork += r.work; } else totalCost += +t.fixedCost || 0;
    const dl = refParseDate(t.deadline);
    r.missedDeadline = dl != null && r.finishDn > dl;
    const b = base && base[t.uid];
    r.base = b && refParseDate(b.start) != null && refParseDate(b.finish) != null
      ? { startDn: refParseDate(b.start), finishDn: refParseDate(b.finish), duration: b.duration, cost: b.cost, work: b.work }
      : null;
    if (r.base) {
      r.startVar = cal.indexOf(r.startDn) - cal.indexOf(r.base.startDn);
      r.finishVar = cal.indexOf(r.finishDn) - cal.indexOf(r.base.finishDn);
      r.costVar = r.cost - r.base.cost;
      r.slipped = r.finishVar > 0;
    }
    r.names = t.assignments.map((a: any) => {
      const res = resByUid[a.res];
      if (!res) return '';
      const label = res.initials || res.name;
      if (res.kind === 'Material') return label + ' [' + num(a.units) + (res.materialLabel ? ' ' + res.materialLabel : '') + ']';
      if (res.kind === 'Cost') return label;
      return label + (a.units !== 100 ? ' [' + a.units + '%]' : '');
    }).filter(Boolean).join(', ');
  });

  // Resource summary
  const resStats: Record<number, any> = {};
  p.resources.forEach((res: any) => {
    const vac: Record<number, boolean> = {};
    (res.vacations || []).forEach((v: string) => { const d = refParseDate(v); if (d != null) vac[d] = true; });
    const wd: unknown[] = res.workDays || DEFAULT_WEEK;
    const capOn = (day: number) => {
      const dn = cal.date(day);
      return vac[dn] || wd.indexOf(weekday(dn)) < 0 ? 0 : res.maxUnits;
    };
    let peak = 0;
    const overDays: number[] = [];
    const L = load[res.uid];
    const ag = agg[res.uid];
    for (const dd in L) {
      if (L[dd] > peak) peak = L[dd];
      if (L[dd] > capOn(+dd) + 1e-9) overDays.push(+dd);
    }
    resStats[res.uid] = {
      peak,
      overDays: overDays.sort((x, y) => x - y),
      over: overDays.length > 0,
      work: ag.work,
      cost: ag.cost,
      qty: ag.qty,
      capOn
    };
  });
  rows.forEach((r: any) => {
    r.over = !r.summary && r.task.assignments.some((a: any) => {
      const st = resStats[a.res];
      return st && st.over && r.segs.some((sg: [number, number]) =>
        st.overDays.some((d: number) => d >= Math.floor(sg[0]) && d < Math.ceil(sg[1]))
      );
    });
  });

  // Earned value
  const ev: any = { bac: 0, bcws: 0, bcwp: 0, acwp: 0 };
  rows.forEach((r: any) => {
    if (r.summary) return;
    ev.bcws += r.bcws; ev.bcwp += r.bcwp; ev.acwp += r.acwp;
    if (r.base) ev.bac += r.base.cost;
  });
  ev.sv = ev.bcwp - ev.bcws;
  ev.cv = ev.bcwp - ev.acwp;
  ev.spi = ev.bcws ? ev.bcwp / ev.bcws : null;
  ev.cpi = ev.acwp ? ev.bcwp / ev.acwp : null;
  ev.eac = ev.cpi ? ev.bac / ev.cpi : totalCost;
  ev.vac = ev.bac - ev.eac;

  const hasTasks = leaves.length > 0;
  return {
    rows, edges, cal, load, contrib, resStats, ev, dayCost,
    cycle: cycle.map((i: number) => i + 1),
    duration: projEF,
    statusDn: status,
    startDn: cal.date(0),
    finishDn: hasTasks ? (projEF > 0 ? cal.date(Math.ceil(projEF) - 1) : cal.date(0)) : cal.date(0),
    totalCost, totalWork
  };
}

function refLevelPass(p: any, movedSet: Record<number, boolean>, s: any): void {
  const resByUid: Record<number, any> = {};
  const usage: Record<number, Record<number, number>> = {};
  const placed: Record<number, boolean> = {};
  p.resources.forEach((r: any) => { resByUid[r.uid] = r; usage[r.uid] = {}; });
  s = s || refSchedule(p);
  const leaves = s.rows.filter((r: any) => !r.summary);
  const predsOf: Record<number, number[]> = {};
  s.edges.forEach((e: any) => { (predsOf[e.to] = predsOf[e.to] || []).push(e.from); });
  let count = 0;
  while (count++ < leaves.length) {
    let ready = s.rows.filter((r: any) =>
      !r.summary && !placed[r.i] && (predsOf[r.i] || []).every((q: number) => placed[q])
    );
    if (!ready.length) ready = s.rows.filter((r: any) => !r.summary && !placed[r.i]);
    if (!ready.length) break;
    ready.sort((a: any, b: any) => {
      const la = a.task.constraint === 'ALAP' ? 1 : 0;
      const lb = b.task.constraint === 'ALAP' ? 1 : 0;
      return (la - lb) || (a.es - b.es) || (b.task.priority - a.task.priority) || (a.slack - b.slack) || (a.id - b.id);
    });
    const r = ready[0];
    const t = r.task;
    const work = t.assignments.filter((a: any) => {
      const res = resByUid[a.res];
      return res && res.kind === 'Work' && a.units <= res.maxUnits;
    });
    const fixed = t.actualStart || t.constraint === 'MSO' || t.constraint === 'MFO' || t.percent > 0;
    const rel: [number, number][] = r.segs.map((sg: [number, number]) => [sg[0] - r.es, sg[1] - r.es]);
    const alap = t.constraint === 'ALAP';
    const dir = alap ? -1 : 1;
    const maxK = alap ? Math.floor(r.es - (r.esEarly || 0)) : 520;
    const fits = (k: number) => work.every((a: any) => {
      const st = s.resStats[a.res];
      const U = usage[a.res];
      return rel.every((sg) => {
        const b0 = r.es + dir * k + sg[0];
        const b1 = r.es + dir * k + sg[1];
        for (let d = Math.floor(b0); d < Math.ceil(b1); d++) {
          const frac = Math.min(b1, d + 1) - Math.max(b0, d);
          if (frac <= 0) continue;
          if ((U[d] || 0) + a.units * frac > st.capOn(d) + 1e-9) return false;
        }
        return true;
      });
    });
    let k = 0;
    if (!fixed && work.length) while (k <= maxK && !fits(k)) k++;
    if (k > maxK) k = 0;
    if (k) { t.levelDelay = (+t.levelDelay || 0) + k; movedSet[t.uid] = true; }
    work.forEach((a: any) => {
      rel.forEach((sg) => {
        const b0 = r.es + dir * k + sg[0];
        const b1 = r.es + dir * k + sg[1];
        for (let d = Math.floor(b0); d < Math.ceil(b1); d++) {
          const frac = Math.min(b1, d + 1) - Math.max(b0, d);
          if (frac > 0) usage[a.res][d] = (usage[a.res][d] || 0) + a.units * frac;
        }
      });
    });
    placed[r.i] = true;
    if (k) s = refSchedule(p);
  }
}

export function refLevel(p: any): { moved: number; unresolved: string[] } {
  p.tasks.forEach((t: any) => { t.levelDelay = 0; });
  const moved: Record<number, boolean> = {};
  let left: string[] = [];
  let s2: any = null;
  for (let pass = 0; pass < 4; pass++) {
    refLevelPass(p, moved, s2);
    s2 = refSchedule(p);
    left = p.resources
      .filter((res: any) => s2.resStats[res.uid].over)
      .map((res: any) => res.name || '(unnamed)');
    if (!left.length) break;
  }
  return { moved: Object.keys(moved).length, unresolved: left };
}
