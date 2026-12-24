import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import OP from '../core';
import Icon from '../components/Icon';

// The "How it works" story on the landing page: one small plan that builds itself while you scroll.
// Its dates, critical path and costs come from the real scheduling engine, so the picture is always right.
// The picture itself is hidden from screen readers; the text of the steps says the same.

const U = OP.util;
const START = '2026-01-05', DAYS = 26, BUILD = 2, LATE_BY = 2;
const PEOPLE = ['Ana', 'Sam'];

// [name, days, tasks it depends on, person, % complete once work has started]
const TASKS: [string, number, number[], number, number][] = [
  ['Research', 4, [], 0, 100],
  ['Design', 3, [0], 1, 100],
  ['Build the app', 6, [1], 0, 50],
  ['Write report', 4, [1], 1, 25],
  ['Test', 3, [2], 1, 0],
  ['Hand in', 0, [3, 4], -1, 0]
];

const STEPS: [string, string, string][] = [
  ['table', 'List the work', 'Type your tasks and how many days they take. Indent them into phases, and the outline becomes your WBS.'],
  ['link', 'Link the tasks', 'Say what depends on what. OpenPlan works out every date and draws the Gantt chart for you.'],
  ['target', 'See what can’t slip', 'The red tasks are the critical path: if one of them is late, the whole project is late. The others have some slack.'],
  ['users', 'Add people and costs', 'Assign team members and rates. Costs are totalled for you, and people with too much work are flagged.'],
  ['clock', 'Track your progress', 'Save a baseline and compare. Here the build takes two days longer: everything after it moves, and the grey bars show the original plan.'],
  ['share', 'Plan together, live', 'Send an invite link and edit the same plan at the same time, without an account. Sam shortens the build, and the plan is back on time.'],
  ['network', 'Get every chart', 'The same tasks become a network diagram, a WBS, a budget and 11 reports. Export them as images or for Excel, or print them as a PDF.']
];
const [LIST, LINK, CRITICAL, COSTS, TRACK, LIVE, CHARTS] = STEPS.map((_, i) => i);

interface Row { start: number; end: number; es: number; ef: number; slack: number; critical: boolean }
interface Schedule { rows: Row[]; days: number; finish: string; cost: string }

function schedule(buildDays: number): Schedule {
  const p = OP.model.blank();
  p.start = START;
  PEOPLE.forEach(name => p.resources.push(OP.model.newResource(p, { name, rate: 20 })));
  TASKS.forEach(([name, days, preds, who], i) => p.tasks.push(OP.model.newTask(p, {
    name, duration: i === BUILD ? buildDays : days, milestone: !days,
    preds: preds.map(k => ({ uid: p.tasks[k].uid, type: 'FS', lag: 0 })),
    assignments: who < 0 ? [] : [{ res: p.resources[who].uid, units: 100 }]
  })));
  const s = OP.schedule(p), zero = U.parseDate(START)!;
  return {
    // A milestone sits at the end of its day, like in the app.
    rows: s.rows.map((r: any) => ({ start: r.startDn - zero + (r.duration ? 0 : 1), end: r.finishDn - zero + 1, es: r.es, ef: r.ef, slack: r.slack, critical: r.critical })),
    days: s.duration, finish: U.fmt(s.finishDn), cost: U.money(s.totalCost, '$')
  };
}

const LINKS = TASKS.flatMap(([, , preds], to) => preds.map(from => [from, to] as const));
const WEEKS = [0, 7, 14, 21].map(d => [d, U.fmt(U.parseDate(START)! + d).split(' ')] as const);

// The boxes of the network diagram, on a grid of three columns and three rows: [column, row].
const NODES: [number, number][] = [[0, 0], [1, 0], [2, 0], [1, 1], [2, 1], [2, 2]];
const NW = 28, NH = 24, nodeX = (i: number) => 3 + NODES[i][0] * 33, nodeY = (i: number) => 6 + NODES[i][1] * 32;

const span = (days: number) => `(100% - var(--st-table) - 16px) * ${(days / DAYS).toFixed(4)}`;
const x = (day: number) => `calc(var(--st-table) + ${span(day)})`;
const rowY = (i: number, part: number) => `calc(var(--st-axis) + var(--st-row) * ${i + part})`;

function netLink(from: number, to: number): CSSProperties {
  const [fc, fr] = NODES[from], [tc, tr] = NODES[to];
  if (fr === tr) return { left: nodeX(from) + NW + '%', top: nodeY(from) + NH / 2 + '%', width: nodeX(to) - nodeX(from) - NW + '%', height: 0 };
  const top = nodeY(from) + NH, left = nodeX(from) + NW / 2;
  return fc === tc ? { left: left + '%', top: top + '%', width: 0, height: nodeY(to) - top + '%' }
    : { left: left + '%', top: top + '%', width: nodeX(to) - left + '%', height: nodeY(to) + NH / 2 - top + '%' };
}

function Stage({ step }: { step: number }) {
  const [plan] = useState(() => schedule(TASKS[BUILD][1]));
  const [late] = useState(() => schedule(TASKS[BUILD][1] + LATE_BY));
  // In the live step, Sam's pointer first moves to the cell; the plan changes a moment later.
  const [fixed, setFixed] = useState(false);
  useEffect(() => {
    if (step < LIVE) { setFixed(false); return; }
    if (step > LIVE || matchMedia('(prefers-reduced-motion: reduce)').matches) { setFixed(true); return; }
    const t = setTimeout(() => setFixed(true), 1300);
    return () => clearTimeout(t);
  }, [step]);

  const isLate = step >= TRACK && !fixed, now = isLate ? late : plan, net = step >= CHARTS;
  const on = (from: number) => (step >= from ? ' on' : '');
  const crit = (i: number) => (step >= CRITICAL && now.rows[i].critical ? ' c' : '');

  return (
    <div className={'st-win' + (net ? ' net' : '')}>
      <div className="st-title">
        <img className="logo" src="./assets/OpenPlan.png" alt="" width={18} height={18} />
        <b>Final-year project</b>
        <span className="spacer" />
        {step >= TRACK && step <= LIVE && <span className={'st-pill' + (isLate ? ' bad' : '')} key={isLate ? 'late' : 'ok'}>{isLate ? LATE_BY + ' days late' : 'On time'}</span>}
        {step === LIVE && <span className="st-people">{PEOPLE.map((n, i) => <i key={n} className={'st-who p' + i}>{n[0]}</i>)}Live</span>}
      </div>

      <div className="st-canvas">
        <div className="st-axis"><span className="st-n">Task</span><span className="st-d">Days</span><span className={'st-w' + on(COSTS)}>Who</span></div>
        {WEEKS.map(([d, label]) => <span key={d} className={'st-week' + on(LINK)} style={{ left: x(d) }}>{label[0]} <i>{label[1]}</i></span>)}

        {TASKS.map(([name, days, , who], i) => (
          <div key={name} className={'st-row' + on(LIST)} style={{ top: rowY(i, 0), transitionDelay: step === LIST ? i * 130 + 'ms' : undefined }}>
            <span className="st-n">{name}</span>
            <span className={'st-d' + (i === BUILD && step >= TRACK ? (isLate ? ' late' : ' ok') : '') + (i === BUILD && step === LIVE ? ' sam' : '')}>{i === BUILD && isLate ? days + LATE_BY : days}</span>
            <span className={'st-w' + on(COSTS)} style={{ transitionDelay: step === COSTS ? i * 90 + 'ms' : undefined }}>{who >= 0 && <><i className={'st-who p' + who}>{PEOPLE[who][0]}</i><em>{PEOPLE[who]}</em></>}</span>
          </div>
        ))}

        {LINKS.map(([a, b], k) => (
          <i key={k} className={'st-link' + on(LINK) + (crit(a) && crit(b) && now.rows[a].slack === now.rows[b].slack ? ' c' : '')} style={{
            left: `calc(${x(now.rows[a].end)} - 7px)`, width: `calc(${span(now.rows[b].start - now.rows[a].end)} + 7px)`,
            top: `calc(${rowY(a, 0.5)} + var(--st-bar) / 2)`, height: `calc(var(--st-row) * ${b - a} - var(--st-bar) / 2)`,
            transitionDelay: step === LINK ? `${450 + k * 130}ms, 0s` : undefined
          }} />
        ))}
        {LINKS.map(([a, b], k) => <i key={k} className={'st-nlink' + (net ? ' on' : '') + (crit(a) && crit(b) ? ' c' : '') + (NODES[a][0] === NODES[b][0] ? ' down' : '')} style={netLink(a, b)} />)}

        {TASKS.map(([name, days, , , done], i) => {
          const r = now.rows[i], base = plan.rows[i];
          const place: CSSProperties = net ? { left: nodeX(i) + '%', top: nodeY(i) + '%', width: NW + '%', height: NH + '%' }
            : days ? { left: x(r.start), width: step >= LINK ? `calc(${span(r.end - r.start)})` : 0, top: `calc(${rowY(i, 0.5)} - var(--st-bar) / 2)`, height: 'var(--st-bar)' }
              : { left: `calc(${x(r.start)} - 6px)`, width: 12, top: `calc(${rowY(i, 0.5)} - 6px)`, height: 12 };
          return [
            days > 0 && <i key={'b' + i} className={'st-base' + (step >= TRACK && !net ? ' on' : '')} style={{ left: x(base.start), width: `calc(${span(base.end - base.start)})`, top: `calc(${rowY(i, 0.5)} + var(--st-bar) / 2 + 2px)` }} />,
            <div key={i} className={'st-bar' + on(LINK) + crit(i) + (days ? '' : ' ms')} style={{ ...place, transitionDelay: step === LINK ? i * 130 + 'ms' : net ? i * 60 + 'ms' : undefined }}>
              {days > 0 && <i className="st-done" style={{ width: step >= TRACK && !net ? done + '%' : 0 }} />}
              <span className="st-node"><b>{name}</b><small>{days ? <>Day {r.es + 1} to {r.ef}</> : 'Milestone'}</small><small className="st-slack">{r.critical ? 'Critical' : 'Slack ' + r.slack + 'd'}</small></span>
            </div>
          ];
        })}

        <span className={'st-cursor' + (step === LIVE ? ' on' : '')} style={{ top: rowY(BUILD, 0.62) }}>
          <svg viewBox="0 0 16 16" width="16" height="16"><path d="M2 1l11 6-5 1.5L5.5 13z" /></svg><b>Sam</b>
        </span>
      </div>

      <div className="st-foot">
        <dl className="st-facts">
          {([['Finish', LINK, now.finish], ['Critical path', CRITICAL, now.days + ' days'], ['Planned cost', COSTS, now.cost]] as [string, number, string][]).map(([k, from, v]) => (
            <div key={k} className={step >= from ? 'on' : ''}><dt>{k}</dt><dd className={isLate ? 'late' : ''}>{step >= from ? v : '–'}</dd></div>
          ))}
        </dl>
        <div className="st-views">
          {[['gantt', 'Gantt'], ['network', 'Network'], ['tree', 'WBS'], ['wallet', 'Budget'], ['report', 'Reports']].map(([icon, label]) => <span key={label} className={label === 'Network' ? 'on' : ''}><Icon name={icon} />{label}</span>)}
        </div>
      </div>
    </div>
  );
}

export default function Story({ children }: { children?: ReactNode }) {
  const list = useRef<HTMLOListElement>(null), stage = useRef<HTMLDivElement>(null);
  // -1 = not on the screen yet, so the first tasks still appear one by one when you get there
  const [step, setStep] = useState(-1);

  // The step that crosses a line near the middle of the screen is the current one. On a phone the picture
  // covers the top half, so the line is lower. The steps touch each other, so there is always exactly one.
  useEffect(() => {
    const root = list.current!.closest('.landing'), items = [...list.current!.children];
    if (!('IntersectionObserver' in window)) { setStep(CHARTS); return; }
    const phone = matchMedia('(max-width: 899px) and (min-height: 561px), (max-width: 599px)');
    let line: IntersectionObserver | undefined;
    const watch = () => {
      line?.disconnect();
      const at = phone.matches ? 72 : 52;
      line = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setStep(items.indexOf(e.target)); }), { root, rootMargin: `-${at}% 0px -${100 - at}% 0px` });
      items.forEach(li => line!.observe(li));
    };
    watch();
    phone.addEventListener('change', watch);
    const seen = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { setStep(s => Math.max(s, LIST)); seen.disconnect(); } }, { root, threshold: 0.4 });
    seen.observe(stage.current!);
    return () => { line?.disconnect(); seen.disconnect(); phone.removeEventListener('change', watch); };
  }, []);

  return (
    <div className="st">
      <div className="st-stage" ref={stage} aria-hidden="true"><Stage step={step} /></div>
      <ol className="st-steps" ref={list}>
        {STEPS.map(([icon, title, text], i) => (
          <li key={title} className={i === Math.max(step, 0) ? 'on' : ''}>
            <div>
              <span className="st-num"><Icon name={icon} />Step {i + 1}</span>
              <h3>{title}</h3>
              <p>{text}</p>
              {i === CHARTS && children}
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}
