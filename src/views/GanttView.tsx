import { useEffect, useLayoutEffect, useMemo, useRef, useState, type JSX, type MouseEvent as RMouseEvent } from 'react';
import OP from '../core';
import { useApp, S, focusKey, rowByUid, ZOOMS, type Store } from '../store';
import { activeCols, colDef, gridItems, menuData, type GroupItem } from '../lib/grid';
import * as ops from '../lib/taskOps';
import { actualDatesError } from '../lib/actualDates';
import Field, { DateField, dateOk } from '../components/Field';
import Icon from '../components/Icon';
import FindBar from '../components/FindBar';
import { CURSORS, barZone, progressAt } from '../lib/ganttDrag';
import { pinchZoomIndex } from '../lib/pinch';
import { FIT_MARGIN, fitZoom } from '../lib/zoom';
import type { Row } from '../types';

const U = OP.util, M = OP.model, C = OP.charts;

// The chart element and its geometry, so ribbon commands can scroll it.
let chartEl: HTMLDivElement | null = null;
let chartGeom: any = null;

export function scrollToSelected() {
  const st = S();
  if (!chartEl || !chartGeom) return;
  const r = st.sel.length ? rowByUid(st.sel[0]) : null;
  chartEl.scrollLeft = Math.max(0, chartGeom.X(r ? r.startDn : st.s.startDn) - 60);
}

// Scroll the table and the chart so a task's row and the start of its bar can be seen.
export function showTask(uid: number) {
  const tr = document.querySelector<HTMLElement>('[data-fk="' + uid + ':name"]')?.closest('tr'), grid = tr?.closest('.grid-pane');
  const ps = chartGeom?.pos[uid];
  // Rows are taller on touch screens while only the table is shown, so measure the row there.
  if (tr && grid?.clientHeight) rowIntoView(grid, tr.offsetTop, tr.offsetHeight);
  else if (chartEl && ps) rowIntoView(chartEl, C.HDR + ps.row * C.ROW, C.ROW);
  scrollToSelected();
}
function rowIntoView(pane: Element, top: number, height: number) {
  // The header stays at the top of the pane and covers the first rows.
  if (top < pane.scrollTop + C.HDR) pane.scrollTop = top - C.HDR;
  else if (top + height > pane.scrollTop + pane.clientHeight) pane.scrollTop = top + height - pane.clientHeight;
}

function showChart() {
  if (S().view !== 'gantt') S().setView('gantt');
  // A phone shows either the table or the chart, never both.
  const phone = matchMedia('(max-width: 640px)').matches;
  if (phone || S().ganttHide === 'chart') S().setUI({ ganttHide: phone ? 'table' : 'none' });
}

export function scrollToToday() {
  showChart();
  requestAnimationFrame(() => {
    if (!chartEl || !chartGeom) return;
    const { s, toast } = S(), today = U.todayDn();
    if (chartGeom.today !== today) chartGeom.setToday(today);
    // The chart can extend well past the last task. Keep the nearer project boundary in view.
    const day = Math.max(s.startDn, Math.min(today, s.finishDn));
    const width = chartEl.clientWidth, margin = Math.min(60, width / 2);
    const offset = today > s.finishDn ? width - margin : margin;
    chartEl.scrollLeft = Math.max(0, chartGeom.X(day) - offset);
    if (today < s.startDn) toast('Today is before the project starts.');
    if (today > s.finishDn) toast('Today is after the project finishes.');
  });
}

// Show the whole project: the most detailed zoom level at which it fits the visible chart, scrolled to its start.
export function fitProject() {
  showChart();
  requestAnimationFrame(() => {
    const { s } = S();
    if (!chartEl) return;
    S().setUI({ zoom: fitZoom(s.finishDn - s.startDn + 1, chartEl.clientWidth) });
    requestAnimationFrame(() => { if (chartEl && chartGeom) chartEl.scrollLeft = Math.max(0, chartGeom.X(s.startDn) - FIT_MARGIN); });
  });
}

let tabFromNew = false;

function taskUids(st: Store) { return gridItems(st).filter((x): x is Row => !(x as GroupItem).group).map(r => r.task.uid); }

function clickSelect(uid: number, e: { shiftKey: boolean; ctrlKey: boolean; metaKey: boolean }) {
  const st = S();
  if (e.shiftKey && st.anchor != null) {
    const list = taskUids(st), a = list.indexOf(st.anchor), b = list.indexOf(uid);
    if (a >= 0 && b >= 0) { st.select(list.slice(Math.min(a, b), Math.max(a, b) + 1), st.anchor); return; }
  }
  if (e.ctrlKey || e.metaKey) {
    const next = st.sel.includes(uid) ? st.sel.filter(u => u !== uid) : st.sel.concat([uid]);
    st.select(next, uid);
    return;
  }
  st.select([uid], uid);
}

function navFrom(uid: number, field: string, dir: 1 | -1) {
  const list = taskUids(S()), i = list.indexOf(uid) + dir;
  if (i >= list.length) focusKey('new');
  else if (i >= 0) focusKey(list[i] + ':' + field);
}

/* ---------- cell commits ---------- */

function commitCell(k: string, uid: number, v: string): boolean | void {
  const st = S(), r = rowByUid(uid), c = colDef(st, k);
  if (!r || !c) return false;
  const edit = (fn: (t: any, p: any) => void | false) => st.commit(p => fn(ops.findTask(p, uid), p));
  if (k === 'name') { edit(t => { t.name = v; }); return; }
  if (k === 'preds') return ops.setPreds(uid, v);
  if (k === 'duration') {
    const d = M.parseDuration(v, st.p.hoursPerDay);
    if (d == null) { st.toast('Enter a duration like 5, 5d, 2w or 16h (up to ' + M.MAX_DAYS + ' days).', true); return false; }
    edit((t, p) => { ops.setDuration(p, t, d); });
    return;
  }
  if (k === 'work') {
    const hrs = parseFloat(v.replace(/[^\d.]/g, ''));
    if (!isFinite(hrs)) { st.toast('Enter work in hours, e.g. 40.', true); return false; }
    let err = '';
    edit((t, p) => { err = ops.setWork(p, t, hrs); if (err) return false; });
    if (err) { st.toast(err, true); return false; }
    return;
  }
  if (k === 'percent') { ops.setPercent(uid, Math.max(0, Math.min(100, Math.round(parseFloat(v) || 0)))); return; }
  if (c.edit === 'number') {
    edit(t => {
      t[c.field!] = Math.max(0, +v.replace(/[^\d.-]/g, '') || 0);
      if (c.field === 'priority') t.priority = Math.min(1000, Math.round(t.priority));
    });
    return;
  }
  if (c.cf) { edit(t => { t.custom[c.cf!] = c.edit === 'cfnum' ? (v === '' ? '' : +v || 0) : v; }); return; }
  if (c.field === 'actualStart' || c.field === 'actualFinish') {
    const cur = ops.findTask(st.p, uid);
    const err = actualDatesError(c.field === 'actualStart' ? v : cur.actualStart, c.field === 'actualFinish' ? v : cur.actualFinish);
    if (err) { st.toast(err, true); return false; }
  }
  if (c.field) {
    edit(t => {
      t[c.field!] = v;
      if (c.field === 'constraint' && (v === 'ASAP' || v === 'ALAP')) t.constraintDate = '';
      if (c.field === 'constraint' && v !== 'ASAP' && v !== 'ALAP' && !t.constraintDate) t.constraintDate = U.iso(r.startDn);
      if (c.field === 'constraintDate' && v && t.constraint === 'ASAP') t.constraint = 'SNET';
      if (c.field === 'actualFinish' && v) { t.percent = 100; if (!t.actualStart) t.actualStart = U.iso(r.startDn); }
    });
  }
}

/* ---------- timeline ---------- */

function Timeline({ st }: { st: Store }) {
  const s = st.s, span = Math.max(1, s.finishDn - s.startDn + 1);
  const pct = (dn: number) => Math.max(0, Math.min(100, (dn - s.startDn) / span * 100));
  const lanes: number[] = [];
  const phases = s.rows.filter((r: Row) => r.task.level === 1 && !r.milestone).map((r: Row) => {
    let lane = 0;
    while (lanes[lane] != null && lanes[lane] >= r.startDn) lane++;
    lanes[lane] = r.finishDn;
    const l = pct(r.startDn);
    return { r, lane, l, w: Math.max(0.8, pct(r.finishDn + 1) - l) };
  });
  // Lanes beyond the three styled ones stack below the track, which grows to fit them.
  const extra = Math.max(0, lanes.length - 3);
  const laneStyle = (lane: number) => (lane < 3 ? {} : { top: 57 + (lane - 3) * 18, height: 15 });
  const today = U.todayDn();
  const pick = (uid: number) => { st.select([uid], uid); requestAnimationFrame(scrollToSelected); };
  return (
    <div className="timeline">
      <div className="tl-inner">
        <div className="tl-date start">Start<b>{U.fmtLong(s.startDn)}</b></div>
        <div className="tl-track" style={extra ? { height: 58 + extra * 18 } : undefined}>
          {phases.map(({ r, lane, l, w }: any) => (
            <div key={r.task.uid} className={'tl-seg lane' + (lane < 3 ? lane : 2)} style={{ left: l + '%', width: w + '%', ...laneStyle(lane) }}
              title={r.task.name + ': ' + U.fmt(r.startDn) + ' – ' + U.fmt(r.finishDn)} onClick={() => pick(r.task.uid)}>
              <span>{r.task.name}</span><small>{U.fmt(r.startDn)} – {U.fmt(r.finishDn)}</small>
            </div>
          ))}
          {s.rows.filter((r: Row) => r.milestone).map((r: Row) => (
            <div key={r.task.uid} className="tl-ms" style={{ left: pct(r.startDn + 1) + '%' }} title={r.task.name + ' — ' + U.fmt(r.startDn)} onClick={() => pick(r.task.uid)}><i /></div>
          ))}
          {today >= s.startDn && today <= s.finishDn && <div className="tl-today" style={{ left: pct(today) + '%' }} title="Today" />}
        </div>
        <div className="tl-date finish">Finish<b>{U.fmtLong(s.finishDn)}</b></div>
      </div>
    </div>
  );
}

/* ---------- grid ---------- */

function Indicators({ st, r }: { st: Store; r: Row }) {
  const t = r.task, out: JSX.Element[] = [];
  if (st.critical && r.critical && !r.summary) out.push(<span key="c" className="crit" title="On the critical path"><Icon name="flag" /></span>);
  if (r.over) out.push(<span key="o" className="over" title="A resource on this task is overallocated"><Icon name="alert" /></span>);
  if (r.conflict) out.push(<span key="x" className="crit" title={r.conflict}><Icon name="alert" /></span>);
  if (r.missedDeadline) out.push(<span key="d" className="crit" title="Finishes after its deadline"><Icon name="deadline" /></span>);
  if (!r.summary && t.constraint !== 'ASAP') out.push(<span key="p" title={M.CONSTRAINTS[t.constraint] + (t.constraintDate ? ' ' + U.fmt(U.parseDate(t.constraintDate)) : '')}><Icon name="pin" /></span>);
  if (r.late && !r.summary) out.push(<span key="l" className="over" title="Behind schedule at the status date"><Icon name="clock" /></span>);
  if (r.percent >= 100) out.push(<span key="k" className="done" title="Complete"><Icon name="check" /></span>);
  if (t.levelDelay) out.push(<span key="v" title={'Delayed ' + U.num(t.levelDelay) + 'd by leveling'}><Icon name="balance" /></span>);
  if (t.notes) out.push(<span key="n" title={t.notes}><Icon name="note" /></span>);
  return <td className="ind"><span className="ind-icons">{out}</span></td>;
}

// Start and Finish show the calculated date. Clicking one (or Enter) opens a date box, which saves on Enter or
// when you leave it, never while you are still typing.
function DateCell({ k, r, onFocus }: { k: 'start' | 'finish'; r: Row; onFocus: () => void }) {
  const uid = r.task.uid, dn = k === 'start' ? r.startDn : r.finishDn, fk = uid + ':' + k;
  const [v, setV] = useState<string | null>(null);   // null = not editing
  const opened = useRef<string | null>(null);        // the date when the box opened; null once it is closed
  const close = () => {
    const was = opened.current;
    opened.current = null;                           // removing the box also blurs it, which must not save again
    setV(null);
    if (was == null || v == null || v === was || !dateOk(v)) return;
    const next = U.parseDate(v)!;
    if (k === 'start') ops.setStart(uid, next); else ops.setFinish(uid, next);
  };
  const label = 'Task ' + r.id + ' ' + k;
  if (v == null) {
    return <button type="button" className="cell" data-fk={fk} aria-label={label + ' ' + U.fmt(dn)} title="Click to change the date" onFocus={onFocus}
      onClick={() => { const x = U.iso(dn); opened.current = x; setV(x); }}
      onKeyDown={e => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!e.altKey) { e.preventDefault(); navFrom(uid, k, e.key === 'ArrowUp' ? -1 : 1); } }
        // Clearing a date must not reach the shortcut that deletes the selected tasks.
        else if (e.key === 'Delete' || e.key === 'Backspace') e.stopPropagation();
      }}>{U.fmt(dn)}</button>;
  }
  return <input type="date" className="cell" autoFocus value={v} aria-label={label} onChange={e => setV(e.target.value)} onBlur={close}
    onKeyDown={e => {
      if (e.key === 'Enter') { e.preventDefault(); close(); navFrom(uid, k, 1); }
      else if (e.key === 'Escape') { opened.current = null; setV(null); focusKey(fk, false); }
    }} />;
}

function Cell({ st, k, r, idx }: { st: Store; k: string; r: Row; idx: any }) {
  const c = colDef(st, k)!, t = r.task, uid = t.uid;
  const focusSel = () => { if (!(st.sel.length === 1 && st.sel[0] === uid)) st.select([uid], uid); };
  if (k === 'id') return <td className="id" onClick={e => clickSelect(uid, e)}>{r.id}</td>;
  if (k === 'ind') return <Indicators st={st} r={r} />;
  if (k === 'name') {
    const lvl = st.group !== 'none' ? 1 : t.level;
    return (
      <td>
        <div className="namecell" style={{ paddingLeft: (lvl - 1) * 16 + 4 }}>
          {r.summary && st.group === 'none'
            ? <button className="caret" aria-label={'Subtasks of ' + t.name} aria-expanded={!st.collapsed[uid]} onClick={() => st.setUI({ collapsed: { ...st.collapsed, [uid]: !st.collapsed[uid] } })}><Icon name={st.collapsed[uid] ? 'chevR' : 'chevD'} /></button>
            : <span className="caret none" />}
          <Field className="cell name" fk={uid + ':name'} value={t.name} placeholder="Task name" spellCheck={false} aria-label={'Task ' + r.id + ' name'}
            onFocus={focusSel} onCommit={v => commitCell('name', uid, v)} onNav={d => navFrom(uid, 'name', d)} />
        </div>
      </td>
    );
  }
  if (k === 'res') {
    return (
      <td className="ro linkish" title={r.summary ? '' : 'Click to assign resources'}
        onClick={() => { st.select([uid], uid); st.setUI({ drawer: true }); focusKey('d:addres', false); }}>
        {r.summary ? '' : r.names || (st.p.resources.length ? '+ assign' : '')}
      </td>
    );
  }
  if (k === 'preds') {
    return <td><Field className="cell" fk={uid + ':preds'} value={M.formatPreds(st.p, t, idx)} spellCheck={false} aria-label={'Task ' + r.id + ' predecessors'}
      onFocus={focusSel} onCommit={v => commitCell('preds', uid, v)} onNav={d => navFrom(uid, 'preds', d)} /></td>;
  }
  if (k === 'start' || k === 'finish') {
    return r.summary
      ? <td className="ro" data-col={k} title="Calculated from its subtasks">{c.get!(r)}</td>
      : <td data-col={k}><DateCell k={k} r={r} onFocus={focusSel} /></td>;
  }
  const ro = !c.edit || (r.summary && c.sumRo);
  const fieldVal = c.field ? String((t as unknown as Record<string, unknown>)[c.field] ?? '') : '';
  const val = c.get ? c.get(r) : c.cf ? (t.custom[c.cf] == null ? '' : String(t.custom[c.cf])) : fieldVal;
  if (ro) return <td className={'ro' + (c.num ? ' num' : '')}>{val}</td>;
  const fk = uid + ':' + k, label = 'Task ' + r.id + ' ' + c.t;
  if (c.edit === 'date') return <td><DateField className="cell" fk={fk} value={fieldVal} aria-label={label} onFocus={focusSel} onCommit={v => { commitCell(k, uid, v); }} /></td>;
  if (c.edit === 'select') {
    return <td><select className="cell" data-fk={fk} value={fieldVal} aria-label={label} onFocus={focusSel} onChange={e => commitCell(k, uid, e.target.value)}>
      {Object.entries(c.options!).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
    </select></td>;
  }
  return <td><Field className={'cell' + (c.num ? ' num' : '')} fk={fk} value={val} spellCheck={false} aria-label={label}
    onFocus={focusSel} onCommit={v => commitCell(k, uid, v)} onNav={d => navFrom(uid, k, d)} /></td>;
}

function Grid({ st, list }: { st: Store; list: (Row | GroupItem)[] }) {
  const ks = activeCols(st), idx = useMemo(() => M.indexByUid(st.p), [st.p]);
  const selSet = new Set(st.sel);
  const here = new Map<number, { name: string; color: string }>();   // tasks other people have selected
  st.collab.people.forEach(x => { if (x.uid != null) here.set(x.uid, x); });
  return (
    <>
      <table className="grid">
        <colgroup>{ks.map(k => <col key={k} style={{ width: colDef(st, k)!.w }} />)}</colgroup>
        <thead><tr>{ks.map(k => <th key={k} className={colDef(st, k)!.num ? 'num' : undefined}>{colDef(st, k)!.t}</th>)}</tr></thead>
        <tbody>
          {list.map((item: any) => item.group
            ? (
              <tr key={item.key} className="grouprow"><td colSpan={ks.length}>
                <div className="namecell">
                  <button className="caret" aria-label={'Tasks in ' + item.label} aria-expanded={!st.collapsed[item.key]} onClick={() => st.setUI({ collapsed: { ...st.collapsed, [item.key]: !st.collapsed[item.key] } })}><Icon name={st.collapsed[item.key] ? 'chevR' : 'chevD'} /></button>
                  <b>{item.label}</b><span className="muted small">&nbsp;· {item.count} task{item.count === 1 ? '' : 's'} · {U.money(item.cost, st.p.currency)}</span>
                </div>
              </td></tr>
            )
            : (
              <tr key={item.task.uid} className={(selSet.has(item.task.uid) ? 'sel ' : '') + (item.summary ? 'summary' : '') + (here.has(item.task.uid) ? ' peer' : '')}
                style={here.has(item.task.uid) ? { '--peer': here.get(item.task.uid)!.color, '--peer-name': JSON.stringify(here.get(item.task.uid)!.name) } as React.CSSProperties : undefined}>
                {ks.map(k => <Cell key={k} st={st} k={k} r={item} idx={idx} />)}
              </tr>
            ))}
          {st.filter === 'all' && st.group === 'none' && (
            <tr className="newrow">
              <td className="id">{st.p.tasks.length + 1}</td><td />
              <td onKeyDownCapture={e => {
                const inp = e.target as HTMLInputElement;
                if (e.key === 'Tab' && !e.shiftKey && inp.value.trim()) { e.preventDefault(); tabFromNew = true; inp.blur(); }
              }}><div className="namecell" style={{ paddingLeft: 4 }}><span className="caret none" />
                <Field className="cell" fk="new" value="" placeholder="Type a new task name and press Enter…" spellCheck={false}
                  onCommit={v => {
                    const toDuration = tabFromNew;
                    tabFromNew = false;
                    if (v.trim()) { const uid = ops.addTaskNamed(v.trim()); if (toDuration) focusKey(uid + ':duration'); }
                    return false;
                  }} onNav={() => focusKey('new', false)} />
              </div></td>
              <td colSpan={Math.max(1, ks.length - 3)} />
            </tr>
          )}
        </tbody>
      </table>
      {!st.p.tasks.length && <div className="empty"><h3>No tasks yet</h3><div>Type a task name in the row above, or load the sample from File › New.</div></div>}
      {!!st.p.tasks.length && !list.length && <div className="empty"><h3>No matching tasks</h3><div>Change the filter to see more tasks.</div></div>}
    </>
  );
}

/* ---------- chart drag editing ---------- */

let drag: any = {};

/* ---------- pinch to zoom the timescale (two fingers on the chart) ---------- */

// The pointers currently touching the chart, and the pinch's start distance and zoom.
const pinchPtrs = new Map<number, { x: number; y: number }>();
let pinch0: { d: number; zi: number } | null = null;

const pinchDrop = (id: number) => { pinchPtrs.delete(id); if (pinchPtrs.size < 2) pinch0 = null; };

// A second finger on the chart ends a bar drag: two fingers mean "zoom", not "edit".
function abortDrag() {
  window.removeEventListener('pointermove', dragMove);
  window.removeEventListener('pointerup', dragEnd);
  document.body.style.cursor = '';
  if (drag.moved) [drag.ghost, drag.line, drag.tip].forEach((n: Element) => n.remove());
  drag.svg?.querySelectorAll('.gbar.link-to').forEach((n: Element) => n.classList.remove('link-to'));
  drag.suppress = true;
  drag.active = false;
}

// Where the pointer is in the chart's own pixels, and which bar (if any) it is over.
function barAt(e: { clientX: number; clientY: number; target: EventTarget | null }) {
  const gEl = (e.target as Element).closest('.gbar') as SVGGElement | null;
  if (!gEl || !chartGeom) return null;
  const uid = +gEl.dataset.uid!, pos = chartGeom.pos[uid], svg = chartEl!.querySelector('svg')!, rect = svg.getBoundingClientRect();
  if (!pos) return null;
  const sx = e.clientX - rect.left, sy = e.clientY - rect.top;
  return { gEl, uid, pos, svg, rect, sx, sy, zone: barZone(sx, sy, pos) };
}

// Show what a press here would do: a resize arrow on the edges, a hand in the middle, a cross on the link handle.
function onChartPointerMove(e: React.PointerEvent<HTMLDivElement>) {
  if (pinchPtrs.has(e.pointerId)) {
    const prev = pinchPtrs.get(e.pointerId)!;
    pinchPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinchPtrs.size === 2 && pinch0) {
      const [a, b] = [...pinchPtrs.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const zi = pinchZoomIndex(pinch0.zi, pinch0.d, d, ZOOMS.length);
      if (ZOOMS[zi] !== S().zoom) S().setUI({ zoom: ZOOMS[zi] });
    } else if (pinchPtrs.size === 1 && e.pointerType === 'touch' && !drag.active) {
      // touch-action is off so the pinch reaches us; one finger still pans the chart.
      e.currentTarget.scrollLeft += prev.x - e.clientX;
      e.currentTarget.scrollTop += prev.y - e.clientY;
    }
    return;
  }
  if (drag.active) return;
  const hit = barAt(e);
  if (hit) hit.gEl.style.cursor = hit.zone && !rowByUid(hit.uid)?.summary ? CURSORS[hit.zone] : 'pointer';
}

function onChartPointerDown(e: React.PointerEvent<HTMLDivElement>) {
  pinchPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinchPtrs.size === 2) {
    const [a, b] = [...pinchPtrs.values()];
    pinch0 = { d: Math.hypot(a.x - b.x, a.y - b.y), zi: ZOOMS.indexOf(S().zoom as any) };
    if (drag.active) abortDrag();
    return;
  }
  if (pinchPtrs.size > 1) return;
  const hit = barAt(e);
  if (!hit || e.button !== 0) return;
  const { uid, pos, svg, rect } = hit, r = rowByUid(uid), zone = hit.zone;
  if (!r || r.summary || !zone) return;
  const ns = 'http://www.w3.org/2000/svg';
  drag = { active: true, uid, r, x0: e.clientX, y0: e.clientY, mode: zone, zone, moved: false, svg, rect, pos, suppress: false };
  drag.ghost = document.createElementNS(ns, 'rect');
  drag.ghost.setAttribute('class', 'ghost');
  drag.ghost.setAttribute('x', pos.s); drag.ghost.setAttribute('y', pos.y - 7);
  drag.ghost.setAttribute('width', Math.max(pos.e - pos.s, 4)); drag.ghost.setAttribute('height', 14);
  drag.line = document.createElementNS(ns, 'line'); drag.line.setAttribute('class', 'ghostline');
  drag.tip = document.createElementNS(ns, 'text'); drag.tip.setAttribute('class', 'ghost-t');
  window.addEventListener('pointermove', dragMove);
  window.addEventListener('pointerup', dragEnd, { once: true });
}

function setTip(e: PointerEvent, text: string) {
  drag.tip.textContent = text;
  drag.tip.setAttribute('x', e.clientX - drag.rect.left + 12);
  drag.tip.setAttribute('y', e.clientY - drag.rect.top - 10);
}

const plural = (n: number, w: string) => n + ' ' + w + (n === 1 ? '' : 's');

function dragMove(e: PointerEvent) {
  const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
  if (!drag.moved && Math.abs(dx) < 4 && Math.abs(dy) < 4) return;
  if (!drag.moved) {
    drag.moved = true; drag.svg.append(drag.ghost, drag.line, drag.tip);
    document.body.style.cursor = drag.zone === 'link' ? 'crosshair' : drag.zone === 'move' ? 'grabbing' : 'ew-resize';
  }
  const g = chartGeom, pos = drag.pos, cal = S().s.cal, days = Math.round(dx / g.ppd), r = drag.r;
  if (drag.mode === 'move' && Math.abs(dy) > C.ROW * 0.7) drag.mode = 'link';   // dragging a bar up or down also links
  if (drag.mode === 'link') {
    drag.ghost.style.display = 'none';
    drag.line.setAttribute('x1', pos.e); drag.line.setAttribute('y1', pos.y);
    drag.line.setAttribute('x2', e.clientX - drag.rect.left); drag.line.setAttribute('y2', e.clientY - drag.rect.top);
    // Light up the bar that would be linked.
    const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('.gbar') as SVGGElement | null;
    const tu = over ? +over.dataset.uid! : 0, ok = tu && tu !== drag.uid;
    drag.svg.querySelectorAll('.gbar.link-to').forEach((n: Element) => n.classList.remove('link-to'));
    if (ok) over!.classList.add('link-to');
    setTip(e, ok ? 'Link to task ' + rowByUid(tu)!.id + ' (finish to start)' : 'Drop on a task to link it');
  } else if (drag.mode === 'move') {
    drag.ghost.setAttribute('x', pos.s + days * g.ppd);
    setTip(e, 'Start ' + U.fmt(cal.date(cal.indexOf(r.startDn + days))) + ' · pinned');
  } else if (drag.mode === 'start') {
    const w = Math.min(days, Math.round((pos.e - pos.s) / g.ppd) - 1);   // the bar always keeps at least a day
    drag.ghost.setAttribute('x', pos.s + w * g.ppd); drag.ghost.setAttribute('width', Math.max(g.ppd, pos.e - pos.s - w * g.ppd));
    const ns = cal.date(cal.indexOf(r.startDn + w)), d = Math.max(1, cal.finishIndex(r.finishDn) - cal.indexOf(ns));
    setTip(e, 'Start ' + U.fmt(ns) + ' · ' + plural(d, 'day'));
  } else if (drag.mode === 'progress') {
    const pct = progressAt(e.clientX - drag.rect.left, pos.s, pos.e), px = pos.s + (pos.e - pos.s) * pct / 100;
    drag.ghost.setAttribute('x', px - 1); drag.ghost.setAttribute('width', 2);
    setTip(e, 'Complete ' + pct + '%');
  } else {
    const nf = Math.max(r.startDn, r.finishDn + days);
    drag.ghost.setAttribute('width', Math.max(g.ppd, pos.e - pos.s + days * g.ppd));
    const fin = Math.max(r.startDn, cal.date(Math.max(0, cal.finishIndex(nf) - 1)));
    setTip(e, 'Finish ' + U.fmt(fin) + ' · ' + plural(Math.max(1, cal.finishIndex(nf) - cal.indexOf(r.startDn)), 'day'));
  }
}

function dragEnd(e: PointerEvent) {
  window.removeEventListener('pointermove', dragMove);
  document.body.style.cursor = '';
  drag.active = false;
  if (!drag.moved) return;
  drag.suppress = true;
  [drag.ghost, drag.line, drag.tip].forEach((n: Element) => n.remove());
  drag.svg.querySelectorAll('.gbar.link-to').forEach((n: Element) => n.classList.remove('link-to'));
  const st = S(), r = drag.r, uid = drag.uid, cal = st.s.cal, days = Math.round((e.clientX - drag.x0) / chartGeom.ppd);
  const gaps = (r.task.splits || []).reduce((a: number, sp: any) => a + (sp.at > 0 && sp.at < r.duration ? +sp.gap || 0 : 0), 0);
  if (drag.mode === 'link') {
    const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('.gbar') as SVGGElement | null;
    const tu = target ? +target.dataset.uid! : 0;
    if (tu && ops.addLink(uid, tu)) st.toast('Linked ' + r.id + ' → ' + rowByUid(tu)!.id + ' (finish to start)');
  } else if (drag.mode === 'progress') {
    const pct = progressAt(e.clientX - drag.rect.left, drag.pos.s, drag.pos.e);
    if (pct !== Math.round(+r.task.percent || 0)) ops.setPercent(uid, pct);
  } else if (drag.mode === 'move') {
    if (days) ops.pinStart(uid, cal.date(cal.indexOf(r.startDn + days)));
  } else if (drag.mode === 'start') {
    const w = Math.min(days, Math.round((drag.pos.e - drag.pos.s) / chartGeom.ppd) - 1);
    if (!w) return;
    const ns = cal.date(cal.indexOf(r.startDn + w)), nd = Math.max(1, cal.finishIndex(r.finishDn) - cal.indexOf(ns) - gaps);
    ops.pinStart(uid, ns, (t, p) => { ops.setDuration(p, t, nd); });
  } else {
    if (!days) return;
    const nf = Math.max(r.startDn, r.finishDn + days);
    const nd = Math.max(1, cal.finishIndex(nf) - cal.indexOf(r.startDn) - gaps);
    st.commit(p => { ops.setDuration(p, ops.findTask(p, uid), nd); });
  }
}

/* ---------- view ---------- */

export default function GanttView() {
  const st = useApp();
  const { p, s, filter, group, sort, collapsed } = st;
  const list = useMemo(
    () => gridItems({ p, s, filter, group, sort, collapsed }),
    [p, s, filter, group, sort, collapsed]
  );
  const md = menuData(st);
  const gridRef = useRef<HTMLDivElement>(null);

  // A finger that lifts outside the pane still ends its pinch there.
  useEffect(() => {
    const drop = (e: PointerEvent) => pinchDrop(e.pointerId);
    window.addEventListener('pointerup', drop);
    window.addEventListener('pointercancel', drop);
    return () => { window.removeEventListener('pointerup', drop); window.removeEventListener('pointercancel', drop); };
  }, []);

  // Safari fires its own gesture events for a pinch; without this it zooms the whole page.
  useEffect(() => {
    const noZoom = (e: Event) => e.preventDefault();
    const pane = document.querySelector('.chart-pane');
    pane?.addEventListener('gesturestart', noZoom);
    pane?.addEventListener('gesturechange', noZoom);
    return () => { pane?.removeEventListener('gesturestart', noZoom); pane?.removeEventListener('gesturechange', noZoom); };
  }, []);

  // The date line is part of the cached SVG. Redraw it when Today is used after midnight.
  const [today, setToday] = useState<number>(U.todayDn);
  const g = useMemo(() => ({
    ...C.gantt({
      p: st.p, s: st.s, rows: list, zoom: st.zoom, critical: st.critical, baseline: st.showBaseline && !!st.p.baseline, edit: true
    }),
    today, setToday
  }), [st.p, st.s, list, st.zoom, st.critical, st.showBaseline, today]);
  chartGeom = g;

  // Selection highlight is drawn into the existing SVG so selecting does not rebuild the chart.
  useLayoutEffect(() => {
    const svg = chartEl?.querySelector('svg');
    if (!svg) return;
    svg.querySelectorAll('.gsel').forEach(n => n.remove());
    const before = svg.querySelector('.gbar'), w = svg.getAttribute('width') || '0';
    st.sel.forEach(uid => {
      const ps = g.pos[uid];
      if (!ps || !before) return;
      const rc = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rc.setAttribute('class', 'gsel');
      rc.setAttribute('x', '0'); rc.setAttribute('y', String(C.HDR + ps.row * C.ROW));
      rc.setAttribute('width', w); rc.setAttribute('height', String(C.ROW));
      svg.insertBefore(rc, before);
    });
  }, [g, st.sel]);

  const conflicts = st.s.rows.filter((r: Row) => r.conflict).length;
  const sync = (from: HTMLDivElement | null, to: HTMLDivElement | null) => {
    if (!from || !to || !to.clientHeight) return;
    if (Math.abs(to.scrollTop - from.scrollTop) > 0.5) to.scrollTop = from.scrollTop;
    if (Math.abs(to.scrollTop - from.scrollTop) > 0.5) from.scrollTop = to.scrollTop;
  };
  const pinHead = (pane: HTMLDivElement | null) => {
    const head = pane?.querySelector('.ghead');
    if (head) head.setAttribute('transform', 'translate(0,' + pane!.scrollTop + ')');
  };
  useLayoutEffect(() => { pinHead(chartEl); }, [g]);

  const hide = st.ganttHide;
  const startSplit = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = e.currentTarget, split = el.parentElement!, grid = gridRef.current!;
    const x0 = e.clientX, total = split.clientWidth - el.offsetWidth;
    const w0 = hide === 'table' ? 0 : hide === 'chart' ? total : grid.offsetWidth;
    el.classList.add('drag');
    el.setPointerCapture(e.pointerId);
    // Dropping the splitter near an edge hides that pane.
    const at = (ev: PointerEvent) => {
      const w = Math.max(0, Math.min(total, w0 + ev.clientX - x0));
      const h: typeof hide = w < 80 ? 'table' : total - w < 120 ? 'chart' : 'none';
      return { h, w: Math.max(160, Math.min(2400, w)) };
    };
    const mv = (ev: PointerEvent) => { const { h, w } = at(ev); split.dataset.hide = h; if (h === 'none') grid.style.width = w + 'px'; };
    const up = (ev: PointerEvent) => {
      el.classList.remove('drag');
      el.removeEventListener('pointermove', mv);
      const { h, w } = at(ev), gridW = h === 'none' ? w : st.gridW;
      split.dataset.hide = h;
      grid.style.width = gridW + 'px';
      S().setUI({ ganttHide: h, gridW });
    };
    el.addEventListener('pointermove', mv);
    el.addEventListener('pointerup', up, { once: true });
  };

  const onChartClick = (e: RMouseEvent<HTMLDivElement>) => {
    if (drag.suppress) { drag.suppress = false; return; }
    const b = (e.target as Element).closest('.gbar') as SVGGElement | null;
    if (b) clickSelect(+b.dataset.uid!, e);
  };

  return (
    <div className="view gantt-view">
      {st.timeline && st.p.tasks.length > 0 && <Timeline st={st} />}
      {st.s.cycle.length > 0 && <div className="alert"><Icon name="alert" />Dependency loop between tasks {st.s.cycle.join(', ')}. Remove one of the links to fix the schedule.</div>}
      {conflicts > 0 && st.filter !== 'conflicts' && (
        <div className="alert warn"><Icon name="alert" />{conflicts} task{conflicts > 1 ? 's have' : ' has'} a constraint that conflicts with its links.{' '}
          <button className="linkbtn" onClick={() => st.setUI({ filter: 'conflicts' })}>Show them</button></div>
      )}
      {(st.filter !== 'all' || st.group !== 'none') && (
        <div className="alert info"><Icon name="filter" />Showing: {md.filters[st.filter] || st.filter}{st.group !== 'none' ? ', grouped by ' + (md.groups[st.group] || st.group) : ''}{' '}
          <button className="linkbtn" onClick={() => st.setUI({ filter: 'all', group: 'none' })}>Show all tasks</button></div>
      )}
      {st.find && <FindBar />}
      <div className="gswitch" role="group" aria-label="Show the task table or the chart">
        <button className={hide !== 'table' ? 'on' : ''} aria-pressed={hide !== 'table'} onClick={() => st.setUI({ ganttHide: 'chart' })}>Table</button>
        <button className={hide === 'table' ? 'on' : ''} aria-pressed={hide === 'table'} onClick={() => st.setUI({ ganttHide: 'table' })}>Chart</button>
      </div>
      <div className="split" data-hide={hide}>
        <div className="grid-pane" ref={gridRef} style={{ width: st.gridW }} onScroll={e => sync(e.currentTarget, chartEl)}>
          <Grid st={st} list={list} />
        </div>
        <div className="splitter" title="Drag to resize, or to either edge to hide a side" onPointerDown={startSplit}>
          <div className="split-btns" onPointerDown={e => e.stopPropagation()}>
            {hide !== 'table' && (
              <button className="flip" title={hide === 'chart' ? 'Show the chart' : 'Hide the task table'} aria-label={hide === 'chart' ? 'Show the chart' : 'Hide the task table'}
                onClick={() => st.setUI({ ganttHide: hide === 'chart' ? 'none' : 'table' })}><Icon name="chevR" /></button>
            )}
            {hide !== 'chart' && (
              <button title={hide === 'table' ? 'Show the task table' : 'Hide the chart'} aria-label={hide === 'table' ? 'Show the task table' : 'Hide the chart'}
                onClick={() => st.setUI({ ganttHide: hide === 'table' ? 'none' : 'chart' })}><Icon name="chevR" /></button>
            )}
          </div>
        </div>
        <div className="chart-pane" ref={el => { chartEl = el; }}
          onScroll={e => { pinHead(e.currentTarget); sync(e.currentTarget, gridRef.current); }}
          onClick={onChartClick}
          onDoubleClick={e => { if ((e.target as Element).closest('.gbar')) st.setUI({ drawer: true }); }}
          onKeyDown={e => {
            const b = (e.target as Element).closest('.gbar') as SVGGElement | null;
            if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); clickSelect(+b.dataset.uid!, e); st.setUI({ drawer: true }); }
          }}
          onPointerDown={onChartPointerDown}
          onPointerMove={onChartPointerMove}
          onPointerUp={e => pinchDrop(e.pointerId)}
          onPointerCancel={e => pinchDrop(e.pointerId)}
          dangerouslySetInnerHTML={{ __html: g.svg + '<div style="height:' + C.ROW * 2 + 'px"></div>' }} />
      </div>
    </div>
  );
}
