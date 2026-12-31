import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import OP from '../core';
import { useStore, S, VIEW_NAMES } from '../store';
import * as ops from '../lib/taskOps';
import Icon from './Icon';
import { toastPlace } from './Toast';
import type { CustomField, Resource } from '../types';
import { version } from '../../package.json';
import { notUsedNote, projectFromTable } from '../lib/io/importTable';
import { shareUrl } from '../lib/share';
import { loadProject, printPrefs, printView } from '../lib/actions';
import { COLLAB_URL } from '../collab/config';
import { CURRENCIES, currencyOf } from '../lib/currencies';
import { fromTemplate, type Template } from '../lib/templates';
import { modKeyLabel } from '../lib/shortcuts';
import { parseDateRanges } from '../lib/dateRanges';
import { fieldsLosingValues } from '../lib/customFields';

const U = OP.util;
const STATUSES = ['Draft', 'In review', 'Approved', 'Baselined', 'Final'];

function Modal({ title, children, onSubmit, okLabel = 'Save', cancelLabel = 'Cancel', noOk, focusCancel }: {
  title: string; children: ReactNode; onSubmit?: (fd: FormData) => boolean | void; okLabel?: ReactNode; cancelLabel?: string; noOk?: boolean; focusCancel?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => S().closeDialog();
  useEffect(() => {
    const d = ref.current!;
    if (d.open) return;
    d.showModal();
    // showModal() focuses the first button, the Close (×) one, so Enter would close the dialog.
    // Start on the first field, else on the main button; a dialog without one keeps the default.
    if (noOk && !focusCancel) return;
    const start = focusCancel ? d.querySelector<HTMLElement>('.dlg-foot .btn:not(.primary)')
      : d.querySelector<HTMLElement>('.dlg-body :is(input:not([type=hidden]), select, textarea):not(:disabled)') || d.querySelector<HTMLElement>('.dlg-foot .btn.primary');
    start?.focus();
  }, [noOk, focusCancel]);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (onSubmit && onSubmit(new FormData(e.currentTarget)) === false) return;
    close();
  };
  return (
    <dialog ref={ref} onClose={close} onCancel={e => { e.preventDefault(); close(); }}>
      <form onSubmit={submit}>
        <div className="dlg-head"><h2>{title}</h2><button type="button" className="icon-btn" aria-label="Close" onClick={close}><Icon name="x" /></button></div>
        <div className="dlg-body">{children}</div>
        <div className="dlg-foot">
          <button type="button" className="btn" onClick={close}>{cancelLabel}</button>
          {!noOk && <button type="submit" className="btn primary">{okLabel}</button>}
        </div>
      </form>
      <div ref={toastPlace} />
    </dialog>
  );
}

function F({ label, name, value, type = 'text', ...rest }: { label: string; name: string; value?: any; type?: string; [k: string]: any }) {
  const years = type === 'date' ? { min: U.MIN_YEAR + '-01-01', max: U.MAX_YEAR + '-12-31' } : {};
  return <label className="field"><span>{label}</span><input className="inp" name={name} type={type} defaultValue={value ?? ''} {...years} {...rest} /></label>;
}

function SettingsDialog() {
  const st = useStore(), p = st.p;
  // Fields keep their ids while being renamed, so task values stay with the right field.
  const [fields, setFields] = useState<CustomField[]>(() => p.customFields.map(f => ({ ...f })));
  const patchField = (k: number, patch: Partial<CustomField>) => setFields(fields.map((f, i) => (i === k ? { ...f, ...patch } : f)));
  const statuses = STATUSES.includes(p.status) || !p.status ? STATUSES : STATUSES.concat([p.status]);
  const [code, setCode] = useState(currencyOf(p.currencyCode, p.currency)?.code || ''), [symbol, setSymbol] = useState(p.currency);
  return (
    <Modal title="Project information" onSubmit={fd => {
      const bad: string[] = [];
      const hol = parseDateRanges(fd.get('holidays'), bad);
      if (bad.length) st.toast('Ignored invalid holiday dates: ' + bad.join(', '), true);
      const days = fd.getAll('pwd').map(Number);
      if (!days.length) { st.toast('Choose at least one working day.', true); return false; }
      const cfs = fields.map(f => ({ ...f, name: f.name.trim() })).filter(f => f.name);
      st.commit(pp => {
        pp.name = String(fd.get('name')).trim() || 'Untitled project';
        pp.organization = String(fd.get('organization'));
        pp.manager = String(fd.get('manager'));
        pp.status = String(fd.get('status'));
        pp.issueDate = String(fd.get('issueDate'));
        pp.start = String(fd.get('start')) || pp.start;
        pp.statusDate = String(fd.get('statusDate'));
        pp.hoursPerDay = Math.max(1, Math.min(24, +fd.get('hoursPerDay')! || 8));
        pp.budget = Math.max(0, +fd.get('budget')! || 0);
        pp.currency = String(fd.get('currency')).trim();
        pp.currencyCode = String(fd.get('currencyCode') || '');
        // People who worked the old project week follow the new one; anyone with their own days keeps them.
        const before = (pp.workDays || [1, 2, 3, 4, 5]).join(), week: number[] = OP.model.weekDays(days);
        pp.workDays = week;
        if (before !== week.join()) pp.resources.forEach(r => { if (r.workDays.join() === before) r.workDays = week.slice(); });
        pp.holidays = hol;
        pp.customFields = cfs;
        const keep = new Set(cfs.map(f => f.id));
        pp.tasks.forEach(t => { Object.keys(t.custom).forEach(id => { if (!keep.has(id)) delete t.custom[id]; }); });
      });
    }}>
      <F label="Project name" name="name" value={p.name} />
      <div className="row2"><F label="Issuing organisation" name="organization" value={p.organization} /><F label="Project manager" name="manager" value={p.manager} /></div>
      <div className="row2">
        <label className="field"><span>Status</span><select className="sel" name="status" defaultValue={p.status}>
          {statuses.map(s => <option key={s}>{s}</option>)}
        </select></label>
        <F label="Date of issue" name="issueDate" value={p.issueDate} type="date" />
      </div>
      <div className="row2"><F label="Project start date" name="start" value={p.start} type="date" required /><F label="Status date (for tracking)" name="statusDate" value={p.statusDate} type="date" /></div>
      <div className="row3">
        <F label="Budget" name="budget" value={p.budget} type="number" min={0} step="any" />
        <label className="field"><span>Currency</span>
          <select className="sel" name="currencyCode" value={code} onChange={e => { setCode(e.target.value); const c = CURRENCIES.find(x => x.code === e.target.value); if (c) setSymbol(c.symbol); }}>
            <option value="">Other (type a symbol)</option>
            {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}
          </select></label>
        <label className="field"><span>Currency symbol</span>
          <input className="inp" name="currency" value={symbol} onChange={e => setSymbol(e.target.value)} /></label>
      </div>
      <div className="row2">
        <F label="Hours per working day" name="hoursPerDay" value={p.hoursPerDay} type="number" min={1} max={24} step="any" />
        <div className="field"><span>Working days</span>
        <div className="chk-row">{[1, 2, 3, 4, 5, 6, 0].map(d => <label key={d} className="chk"><input type="checkbox" name="pwd" value={d} defaultChecked={(p.workDays || [1, 2, 3, 4, 5]).includes(d)} />{U.DAYS[d]}</label>)}</div></div>
      </div>
      <label className="field"><span>Holidays (one date per line, YYYY-MM-DD, or a range like 2026-12-24..2027-01-02) — extra non-working days</span>
        <textarea className="inp" name="holidays" rows={3} defaultValue={(p.holidays || []).join('\n')} /></label>
      <div className="field"><span>Custom task fields</span>
        <div className="mini-list">
          {fields.map((f, k) => (
            <div className="mini-row cf" key={f.id}>
              <input className="inp" aria-label="Field name" placeholder="e.g. Owner" value={f.name} onChange={e => patchField(k, { name: e.target.value })} />
              <select className="sel" aria-label="Field type" value={f.type} onChange={e => patchField(k, { type: e.target.value as CustomField['type'] })}>
                <option value="text">Text</option><option value="number">Number</option>
              </select>
              <button type="button" className="icon-btn" aria-label="Remove field" onClick={() => setFields(fields.filter((_, i) => i !== k))}><Icon name="x" /></button>
            </div>
          ))}
          <button type="button" className="btn ghost" onClick={() => setFields(fields.concat([{ id: 'c' + Date.now().toString(36) + fields.length, name: '', type: 'text' }]))}><Icon name="plus" />Add field</button>
        </div>
        <div role="status">
          {fieldsLosingValues(p, fields).map(f => (
            <p className="alert warn inline" key={f.id}>{f.tasks === 1
              ? `${f.name} has a value in 1 task. It is deleted when you press Save.`
              : `${f.name} has values in ${f.tasks} tasks. They are deleted when you press Save.`}</p>
          ))}
        </div>
      </div>
    </Modal>
  );
}

function RecurringDialog() {
  const st = useStore();
  return (
    <Modal title="Recurring task" okLabel="Create" onSubmit={fd => {
      const name = String(fd.get('name')).trim(), first = U.parseDate(String(fd.get('first')));
      if (!name) { st.toast('Give the recurring task a name.', true); return false; }
      if (first == null) { st.toast('Choose a valid first occurrence date.', true); return false; }
      ops.createRecurring({
        name, first, duration: Math.max(0, +fd.get('duration')! || 0),
        count: Math.max(1, Math.min(104, +fd.get('count')! || 1)), every: Math.max(1, +fd.get('every')! || 1), unit: String(fd.get('unit'))
      });
      st.setView('gantt');
    }}>
      <F label="Task name" name="name" value="Sprint review" required />
      <div className="row3">
        <F label="Duration (days)" name="duration" value={1} type="number" min={0} step={0.5} />
        <F label="First occurrence" name="first" value={U.iso(st.s.startDn)} type="date" required />
        <F label="Occurrences" name="count" value={4} type="number" min={1} max={104} />
      </div>
      <div className="row2">
        <label className="field"><span>Repeat</span><select className="sel" name="unit" defaultValue="week">
          <option value="week">Weekly</option><option value="month">Monthly</option><option value="day">Daily (working days)</option>
        </select></label>
        <F label="Every" name="every" value={2} type="number" min={1} max={52} />
      </div>
      <p className="muted small">Creates a summary task with one subtask per occurrence, each fixed with a “Start no earlier than” date.</p>
    </Modal>
  );
}

function ResourceDialog({ uid }: { uid: number }) {
  const st = useStore(), r = st.p.resources.find(x => x.uid === uid) as Resource;
  if (!r) return null;
  const rates = (r.rates || []).map(e => e.from + ' ' + e.rate).join('\n');
  return (
    <Modal title={r.name || 'Resource'} onSubmit={fd => {
      // A work resource with no working days is never available, so it would be overallocated everywhere.
      if (r.kind === 'Work' && !fd.getAll('wd').length) { st.toast('Choose at least one working day.', true); return false; }
      const badVac: string[] = [], badRate: string[] = [];
      const vac = parseDateRanges(fd.get('vacations'), badVac);
      const rateList: { from: string; rate: number }[] = [];
      String(fd.get('rates') || '').split('\n').forEach(line => {
        const m = /^\s*(\d{4}-\d{2}-\d{2})[\s,;]+(\d+(?:\.\d+)?)\s*$/.exec(line);
        if (m) rateList.push({ from: m[1], rate: +m[2] });
        else if (line.trim()) badRate.push(line.trim());
      });
      const notes: string[] = [];
      if (badVac.length) notes.push(badVac.length + ' bad vacation date(s): ' + badVac.join(', '));
      if (badRate.length) notes.push(badRate.length + ' rate line(s): ' + badRate.join(', ') + ' — write "date rate" on each line, e.g. 2026-03-01 45');
      if (notes.length) st.toast('Ignored ' + notes.join('; ') + '.', true);
      st.commit(p => {
        const x = p.resources.find(y => y.uid === uid)!;
        if (x.kind === 'Work') {
          x.workDays = fd.getAll('wd').map(Number).sort();
          x.vacations = vac;
          x.rates = rateList.sort((a, b) => (a.from < b.from ? -1 : 1));
        }
        if (x.kind === 'Material') x.materialLabel = String(fd.get('materialLabel') || '');
        if (x.kind !== 'Cost') x.costPerUse = Math.max(0, +fd.get('costPerUse')! || 0);
      });
    }}>
      {r.kind === 'Work' && <>
        <div className="field" role="group" aria-label="Working days"><span>Working days</span><div className="chk-row">
          {[1, 2, 3, 4, 5, 6, 0].map(d => <label key={d} className="chk"><input type="checkbox" name="wd" value={d} defaultChecked={r.workDays.includes(d)} />{U.DAYS[d]}</label>)}
        </div></div>
        <label className="field"><span>Vacations / days off (one date per line, or a range like 2026-12-24..2027-01-02)</span><textarea className="inp" name="vacations" rows={3} defaultValue={r.vacations.join('\n')} /></label>
        <label className="field"><span>Rate changes (one per line: effective date and new hourly rate)</span><textarea className="inp" name="rates" rows={3} placeholder={'YYYY-MM-DD rate, one per line, e.g.\n2026-04-01 45'} defaultValue={rates} /></label>
        <p className="muted small">Working days and vacations set when this person is available: they drive overallocation warnings and resource leveling.</p>
      </>}
      {r.kind === 'Material' && <F label="Material label (unit)" name="materialLabel" value={r.materialLabel} placeholder="e.g. licences, servers" />}
      {r.kind !== 'Cost'
        ? <F label={'Cost per use (' + st.p.currency + ')'} name="costPerUse" value={r.costPerUse} type="number" min={0} step="any" />
        : <p className="muted">Cost resources (travel, licences, fees) have no rate: enter the amount on each task assignment.</p>}
    </Modal>
  );
}

function shortcutRows(): [ReactNode, string][] {
  const mod = modKeyLabel();
  return [
    [<><kbd>Enter</kbd> <kbd>↑</kbd> <kbd>↓</kbd></>, 'Move between rows'],
    [<><kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>→</kbd> / <kbd>←</kbd></>, 'Indent / outdent'],
    [<><kbd>Alt</kbd>+<kbd>Shift</kbd>+<kbd>↑</kbd> / <kbd>↓</kbd></>, 'Move task up / Move task down'],
    [<><kbd>{mod}</kbd>+<kbd>F2</kbd></>, 'Link the selected tasks'],
    [<><kbd>{mod}</kbd>+<kbd>Shift</kbd>+<kbd>F2</kbd></>, 'Unlink the selected tasks'],
    [<kbd>Ins</kbd>, 'Insert a new task'],
    [<><kbd>Del</kbd> / <kbd>Backspace</kbd></>, 'Delete the selected tasks'],
    [<><kbd>{mod}</kbd>+<kbd>F</kbd></>, 'Find a task by name in the Gantt Chart'],
    [<><kbd>{mod}</kbd>+<kbd>Z</kbd> / <kbd>Y</kbd></>, 'Undo / redo'],
    [<><kbd>{mod}</kbd>+<kbd>S</kbd></>, 'Save to a file'],
    [<><kbd>{mod}</kbd>+<kbd>P</kbd></>, 'Print'],
    [<><kbd>Ctrl</kbd>+<kbd>F1</kbd></>, 'Hide or show the toolbar']
  ];
}

function AboutDialog() {
  return (
    <Modal title="About OpenPlan" cancelLabel="Close" noOk>
      <div className="about-head">
        <img src="./assets/OpenPlan.png" alt="" width={44} height={44} />
        <div><h3>OpenPlan</h3><span className="muted">Version {version} · Free, browser-based project planning</span></div>
      </div>
      <p>Plan with a WBS, Gantt chart, critical path, network diagram, resources, leveling, baselines, tracking, earned value, budget and reports. Your project is saved automatically in this browser only; use <b>File › Save</b> to keep a copy as an .openplan file.</p>
      <section className="about-sec">
        <h4>Keyboard shortcuts</h4>
        <table className="about-keys"><tbody>{shortcutRows().map(([keys, action]) => <tr key={action}><td>{keys}</td><td>{action}</td></tr>)}</tbody></table>
      </section>
      <section className="about-sec">
        <h4>Tips</h4>
        <dl className="about-tips">
          <dt>Rename the project</dt><dd>Click the name in the title bar. <kbd>Enter</kbd> saves, <kbd>Esc</kbd> cancels.</dd>
          <dt>Gantt chart</dt><dd>Drag a bar to move it (this pins its start with a “Start no earlier than” constraint). Drag the left or right edge to change the start or the length, the round handle after a bar onto another bar to link the two, or the small marker under a bar to set the percent complete.</dd>
          <dt>Predecessors</dt><dd>Type task IDs separated by commas. Link types are FS (default), SS, FF and SF, with optional lag, e.g. <code>3, 5SS+2d, 7FF-1d</code>.</dd>
        </dl>
      </section>
      <p className="about-foot muted">Open source under the <a href="https://github.com/MNSBaanu/OpenPlan/blob/main/LICENSE" target="_blank" rel="noreferrer">MIT License</a> · <a href="./third-party-notices.txt" target="_blank" rel="noreferrer">Open-source notices</a> · <a href="https://github.com/MNSBaanu/OpenPlan" target="_blank" rel="noreferrer">Source on GitHub</a> · Made by MNS Baanu</p>
    </Modal>
  );
}

function ImportDialog() {
  const [text, setText] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const result = useMemo(() => {
    if (!text.trim()) return null;
    try { return projectFromTable(text); } catch (e: any) { return { error: e.message as string }; }
  }, [text]);
  const ok = result && 'project' in result ? result : null;
  const pickFile = async (file?: File) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { S().toast('That file is larger than 5 MB. Choose a CSV task list.', true); return; }
    setText(await file.text());
  };
  return (
    <Modal title="Import tasks from Excel or CSV" okLabel="Import" onSubmit={() => {
      if (!ok) return false;
      loadProject(ok.project, 'Imported ' + ok.tasks + ' task' + (ok.tasks > 1 ? 's' : '') + (ok.warnings.length ? '. ' + ok.warnings.join('; ') + '.' : ''));
    }}>
      <p>Copy the task list in Excel or Google Sheets and paste it below, or choose a CSV file. Columns are matched by their headings: Task Name, Duration, Predecessors, Resources, Level or WBS, % Complete and Notes. Without headings, the columns are read as task name, duration and predecessors.</p>
      <textarea className="inp mono" id="import-text" rows={9} value={text} onChange={e => setText(e.target.value)} aria-label="Task list"
        placeholder={['Task Name, Duration, Predecessors', 'Design, 5', 'Build, 10, 1', 'Launch, 0, 2'].join('\n')} />
      <div className="row-actions">
        <button type="button" className="btn" onClick={() => fileRef.current?.click()}><Icon name="upload" />Choose CSV file…</button>
        <input ref={fileRef} type="file" accept=".csv,.tsv,.txt,text/csv" hidden onChange={e => pickFile(e.target.files?.[0])} />
      </div>
      {ok && <p className="muted">Found {ok.tasks} task{ok.tasks > 1 ? 's' : ''} and {ok.resources} resource{ok.resources === 1 ? '' : 's'}. Importing replaces the current plan, which you can bring back from File › Open › Restore Previous Project.</p>}
      {ok && ok.ignored.length > 0 && <p className="muted">{notUsedNote(ok.ignored)}</p>}
      {ok && ok.warnings.length > 0 && <p className="alert warn inline">{ok.warnings.join('; ')}.</p>}
      {result && 'error' in result && <p className="alert inline">{result.error}</p>}
    </Modal>
  );
}

function ShareDialog() {
  const [url, setUrl] = useState(''), [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { shareUrl(S().p).then(setUrl, (e: Error) => setError(e.message)); }, []);
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); S().toast('Share link copied'); }
    catch { inputRef.current?.select(); S().toast(`Press ${modKeyLabel()}+C to copy the selected link.`); }
  };
  return (
    <Modal title="Share a copy of this plan" cancelLabel="Close" noOk>
      <p>Anyone who opens this link gets their own copy of the plan in their browser. Their changes don't affect yours. The plan travels inside the link and is never uploaded.</p>
      <div className="share-row">
        <input ref={inputRef} className="inp" id="share-url" readOnly value={url || 'Creating link…'} aria-label="Share link" onFocus={e => e.target.select()} />
        <button type="button" className="btn primary" disabled={!url} onClick={copy}><Icon name="link" />Copy link</button>
      </div>
      {url && <p className="muted small">Link length: {Math.ceil(url.length / 1024)} KB.{url.length > 8000 ? ' Some chat and email apps cut off long links; if it does not open, send the .openplan file instead.' : ''}</p>}
      {error && <p className="alert inline">Could not create the link: {error}</p>}
      {COLLAB_URL && <LiveSection />}
    </Modal>
  );
}

// Start, share or leave a live session, where several people edit the same plan at once.
function LiveSection() {
  const info = useStore(s => s.collab);
  const [busy, setBusy] = useState(false);
  const linkRef = useRef<HTMLInputElement>(null);
  const copy = async () => {
    try { await navigator.clipboard.writeText(info.link); S().toast('Invite link copied'); }
    catch { linkRef.current?.select(); S().toast(`Press ${modKeyLabel()}+C to copy the selected link.`); }
  };
  const start = async () => { setBusy(true); try { await (await import('../collab/session')).startSession(); } finally { setBusy(false); } };
  const leave = async () => (await import('../collab/session')).leaveSession();
  const rename = async (name: string) => (await import('../collab/session')).setMyName(name);
  const ready = info.status === 'live' || info.status === 'offline';
  const state = info.status === 'live' ? (info.peers > 1 ? info.peers + ' people are in this session' : 'You are the only one here so far')
    : info.status === 'offline' ? 'Connection lost. Reconnecting; your changes are kept and will be sent.' : 'Connecting…';
  return (
    <section className="live-box" aria-label="Live collaboration">
      <h3>Edit together, live</h3>
      {info.status === 'off' ? <>
        <p className="muted">Several people edit the same plan at the same time. Changes appear for everyone as they happen. Everything is encrypted in your browser, so the relay server only sees scrambled data. A session ends 30 days after its last change.</p>
        <button type="button" className="btn primary" disabled={busy} onClick={start}><Icon name="users" />Start a live session</button>
      </> : <>
        <p><b>{state}</b></p>
        <label className="field"><span>Your name (shown to the others and on your comments)</span>
          <input className="inp" name="myname" aria-label="Your name" maxLength={30} placeholder="Someone" defaultValue={info.me && info.me.name !== 'Someone' ? info.me.name : ''}
            onBlur={e => rename(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} />
        </label>
        {info.status === 'live' && <ul className="people" aria-label="People in this session">
          {[info.me, ...info.people].filter(Boolean).map(x => <li key={x!.id}><i style={{ background: x!.color }} aria-hidden="true" />{x!.name}{x!.id === info.me!.id && <span className="muted small"> (you)</span>}</li>)}
        </ul>}
        <p className="muted small">Send this invite link to the people you want to edit with. Anyone with the link can edit. A view-only link is not possible, because the server never sees your plan and so cannot tell who may change it. Share the link only with people you trust, or send them a file or a share link (a copy) instead.</p>
        {/* Until the plan is in the session, someone opening the link would find it empty. */}
        <div className="share-row">
          <input ref={linkRef} className="inp" readOnly value={ready ? info.link : 'Creating link…'} aria-label="Invite link" onFocus={e => e.target.select()} />
          <button type="button" className="btn primary" disabled={!ready} onClick={copy}><Icon name="link" />Copy invite</button>
        </div>
        <p><button type="button" className="btn" onClick={leave}>Leave the session</button></p>
      </>}
    </section>
  );
}

// Paper and direction for printing a chart. A tall Gantt chart is split over pages, with its header on every page.
function PrintDialog() {
  const st = useStore(), saved = printPrefs(), gantt = st.view === 'gantt';
  return (
    <Modal title="Print" okLabel="Print" onSubmit={fd => {
      const o = { paper: String(fd.get('paper')), landscape: fd.get('direction') !== 'portrait', fitOne: fd.get('fit') === 'on' };
      setTimeout(() => printView(o), 50);
    }}>
      <p>Printing the <b>{VIEW_NAMES[st.view]}</b>. In the print window, choose “Save as PDF” as the printer to make a PDF.</p>
      <div className="row2">
        <label className="field"><span>Paper</span><select className="sel" name="paper" defaultValue={saved.paper}>
          <option value="A4">A4</option><option value="A3">A3</option><option value="Letter">US Letter</option>
        </select></label>
        <label className="field"><span>Direction</span><select className="sel" name="direction" defaultValue={saved.landscape ? 'landscape' : 'portrait'}>
          <option value="landscape">Landscape</option><option value="portrait">Portrait</option>
        </select></label>
      </div>
      {gantt && <label className="chk"><input type="checkbox" name="fit" defaultChecked={saved.fitOne} />Fit the whole chart on one page (the text gets smaller)</label>}
      {gantt && <p className="muted small">A long Gantt chart is split over several pages. Rows are never cut, and the dates stay at the top of every page.</p>}
    </Modal>
  );
}

function TemplateDialog({ template }: { template: Template }) {
  return (
    <Modal title={'Use template: ' + template.name} okLabel="Use template" onSubmit={fd => {
      const start = String(fd.get('start') || '').trim();
      loadProject(fromTemplate(template, start || undefined), template.name + ' template loaded');
    }}>
      <p>Start a new plan from the “{template.name}” template. The current one can be restored from File › Open › Restore Previous Project.</p>
      <F label="Start date" name="start" value={U.iso(U.todayDn())} type="date" />
    </Modal>
  );
}

function ConfirmDialog({ title, message, okLabel, onOk, focusCancel }: { title: string; message: string; okLabel: string; onOk: () => void; focusCancel?: boolean }) {
  return (
    <Modal title={title} okLabel={okLabel} focusCancel={focusCancel} onSubmit={() => { S().closeDialog(); onOk(); return false; }}>
      <p className="confirm-msg">{message}</p>
    </Modal>
  );
}

export default function DialogHost() {
  const dialog = useStore(s => s.dialog);
  if (!dialog) return null;
  switch (dialog.type) {
    case 'settings': return <SettingsDialog />;
    case 'recurring': return <RecurringDialog />;
    case 'resource': return <ResourceDialog uid={dialog.props.uid} />;
    case 'about': return <AboutDialog />;
    case 'import': return <ImportDialog />;
    case 'share': return <ShareDialog />;
    case 'print': return <PrintDialog />;
    case 'template': return <TemplateDialog template={dialog.props.template} />;
    case 'confirm': return <ConfirmDialog {...dialog.props} />;
    default: return null;
  }
}
