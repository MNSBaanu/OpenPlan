import OP from '../../core';
import type { Project } from '../../types';

const M = OP.model;

// Picks the separator from the first nonblank line: a tab if there is one, otherwise ; or , whichever appears more often.
// Characters inside quoted cells don't count, so a heading such as "Task; name" doesn't decide it.
function detectSeparator(text: string): string {
  const count: Record<string, number> = { '\t': 0, ';': 0, ',': 0 };
  let quoted = false, cellStart = true;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (!quoted && (c === '\n' || c === '\r')) break;
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') i++;
      else if (c === '"') quoted = false;
    } else if (c === '"' && cellStart) quoted = true;
    else if (c in count) count[c]++;
    cellStart = !quoted && c in count;
  }
  return count['\t'] ? '\t' : count[';'] > count[','] ? ';' : ',';
}

// Splits CSV, or tab-separated text pasted from Excel or Sheets, into rows of cells.
export function parseTable(text: string): string[][] {
  // Stop at the last leading line break so the first row keeps its indentation and empty cells.
  text = text.replace(/^\s*[\r\n]/, '');
  const sep = detectSeparator(text);
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === sep) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(v => v.trim()));
}

const COLUMNS: [keyof Cols, RegExp][] = [
  ['id', /^(id|#|no\.?|number|task id)$/i], ['wbs', /^wbs/i], ['level', /^(outline )?level$/i],
  ['name', /^(task|activity|name|title|summary|task name|activity name|task title)$/i],
  ['duration', /^(duration|days|length)( \(days\))?$/i], ['preds', /^(predecessors?|depends on|dependencies)$/i],
  ['resources', /^(resources?|resource names|assigned to|assignee|owner|who)$/i],
  ['percent', /^(% ?complete|percent complete|progress|%)$/i], ['notes', /^(notes?|comments?|description)$/i]
];
type Cols = { id?: number; wbs?: number; level?: number; name?: number; duration?: number; preds?: number; resources?: number; percent?: number; notes?: number };

export interface ImportResult { project: Project; tasks: number; resources: number; warnings: string[]; ignored: string[] }

// The quiet line under the import result naming the headings that were not read. The dates sentence
// is added only when a Start or Finish column was left out, since OpenPlan works out dates itself.
export function notUsedNote(ignored: string[]): string {
  if (!ignored.length) return '';
  const note = 'Not used: ' + ignored.join(', ') + '.';
  return ignored.some(h => /\b(?:start|finish)\b/i.test(h)) ? note + ' OpenPlan calculates the dates from the durations and the links.' : note;
}

// Builds a new project from a task table. Columns are found by their headings; without headings the
// columns are read as task name, duration and predecessors. Predecessors refer to the ID column, or row numbers.
export function projectFromTable(text: string): ImportResult {
  const rows = parseTable(text), warnings: string[] = [];
  if (!rows.length) throw new Error('There are no rows to import.');
  const cols: Cols = {}, matched = new Set<number>();
  rows[0].forEach((h, i) => {
    const hit = COLUMNS.find(([k, re]) => cols[k] == null && re.test(h.trim()));
    if (hit) { cols[hit[0]] = i; matched.add(i); }
  });
  const hasHeader = cols.name != null;
  // Headings that were not read, in the order they appear and once each. Without headings there are none.
  const ignored: string[] = [], seen = new Set<string>();
  if (hasHeader) rows[0].forEach((h, i) => {
    const heading = h.trim();
    if (!heading || matched.has(i) || seen.has(heading)) return;
    seen.add(heading);
    ignored.push(heading);
  });
  if (!hasHeader) Object.assign(cols, { name: 0, duration: 1, preds: 2 });
  const data = hasHeader ? rows.slice(1) : rows;
  const get = (r: string[], k: keyof Cols) => (cols[k] == null ? '' : (r[cols[k]!] ?? '').trim());

  let p = M.blank();
  p.name = 'Imported plan';
  const resByName = new Map<string, number>(), idToRow = new Map<string, number>(), predText: string[] = [];
  let badDur = 0;
  data.forEach((r, i) => {
    const raw = cols.name == null ? '' : r[cols.name] ?? '';
    const name = raw.trim();
    if (!name) return;
    let level = parseInt(get(r, 'level'), 10);
    if (!(level >= 1)) level = get(r, 'wbs') ? get(r, 'wbs').split('.').filter(Boolean).length : Math.floor((raw.length - raw.trimStart().length) / 2) + 1;
    const durText = get(r, 'duration');
    let duration = durText ? M.parseDuration(durText, p.hoursPerDay) : 1;
    if (duration == null) { badDur++; duration = 1; }
    const t = M.newTask(p, { name, level: Math.min(level, 20), duration, milestone: duration === 0, percent: Math.max(0, Math.min(100, parseFloat(get(r, 'percent')) || 0)), notes: get(r, 'notes') });
    get(r, 'resources').split(/[,;]/).map(s => s.trim()).filter(Boolean).forEach(entry => {
      const m = /^(.*?)\s*(?:\[(\d+(?:\.\d+)?)%\])?$/.exec(entry)!, rname = m[1], key = rname.toLowerCase();
      if (!resByName.has(key)) {
        const res = M.newResource(p, { name: rname, initials: M.initials(rname) });
        p.resources.push(res);
        resByName.set(key, res.uid);
      }
      const resId = resByName.get(key)!;
      if (!t.assignments.some((a: any) => a.res === resId)) t.assignments.push({ res: resId, units: m[2] ? +m[2] : 100 });
    });
    idToRow.set(get(r, 'id') || String(i + 1), p.tasks.length + 1);
    p.tasks.push(t);
    predText.push(get(r, 'preds'));
  });
  if (!p.tasks.length) throw new Error('No task names were found. Put task names in the first column, or add a "Task Name" heading.');
  // Rewrite each predecessor's ID as the task's row number, keeping its link type and lag.
  const toRows = (text: string) => text.split(/[,;]/).map(part => {
    // An ID may itself contain a dash or letters (T-1, A1), so try the whole entry before reading a link type or lag.
    const whole = idToRow.get(part.trim());
    if (whole != null) return String(whole);
    const m = /^\s*(.+?)\s*(FS|SS|FF|SF)?\s*([+-]\s*\d+(?:\.\d+)?\s*d?)?\s*$/i.exec(part);
    return m ? (idToRow.get(m[1]) ?? m[1]) + (m[2] || '') + (m[3] || '').replace(/\s/g, '') : part;
  }).join(',');
  let badPreds = 0;
  p.tasks.forEach((t: any, i: number) => {
    const res = M.parsePreds(p, toRows(predText[i]), t.uid);
    t.preds = res.preds;
    badPreds += res.errors.length;
  });
  if (badDur) warnings.push(badDur + ' duration' + (badDur > 1 ? 's were' : ' was') + ' not understood and set to 1 day');
  if (badPreds) warnings.push(badPreds + ' predecessor' + (badPreds > 1 ? 's were' : ' was') + ' not understood and skipped');
  p = M.normalize(p);
  return { project: p, tasks: p.tasks.length, resources: p.resources.length, warnings, ignored };
}
