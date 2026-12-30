/*
 * OpenPlan core: utilities, working-day calendar, project model and scheduler.
 * Scheduling uses the critical path method: a forward pass for early dates,
 * a backward pass for late dates, then total/free slack and the critical path.
 */
const OP = {};

/* ---------- utilities ---------- */

OP.util = (function () {
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var fullYear = false;
  function setFullYear(on) { fullYear = !!on; }

  // Dates are handled as whole day numbers (days since 1970-01-01, UTC) to avoid timezone drift.
  // A date outside these years is not a date: the chart draws every day up to the last one, so a single task in the
  // year 9999 would freeze the browser. 2149 is also the last year in Microsoft Project.
  var MIN_YEAR = 1900, MAX_YEAR = 2149;
  var MONTH_DAYS = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  function parseDate(s) {
    if (!s) return null;
    if (typeof s !== 'string') s = String(s);
    if (s.length < 10 || s.charCodeAt(4) !== 45 || s.charCodeAt(7) !== 45) return null;
    var y = 0, i, c;
    for (i = 0; i < 4; i++) {
      c = s.charCodeAt(i) - 48;
      if (c < 0 || c > 9) return null;
      y = y * 10 + c;
    }
    if (y < MIN_YEAR || y > MAX_YEAR) return null;
    var m1 = s.charCodeAt(5) - 48, m2 = s.charCodeAt(6) - 48;
    var d1 = s.charCodeAt(8) - 48, d2 = s.charCodeAt(9) - 48;
    if (m1 < 0 || m1 > 9 || m2 < 0 || m2 > 9 || d1 < 0 || d1 > 9 || d2 < 0 || d2 > 9) return null;
    var mo = m1 * 10 + m2, d = d1 * 10 + d2;
    if (mo < 1 || mo > 12 || d < 1) return null;
    var dim = mo === 2 && (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)) ? 29 : MONTH_DAYS[mo];
    if (d > dim) return null;
    var yr = mo <= 2 ? y - 1 : y;
    var era = Math.floor(yr / 400);
    var yoe = yr - era * 400;
    var doy = Math.floor((153 * (mo + (mo > 2 ? -3 : 9)) + 2) / 5) + d - 1;
    var doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
    return era * 146097 + doe - 719468;
  }
  function toDate(dn) { return new Date(dn * 864e5); }
  function iso(dn) { return toDate(dn).toISOString().slice(0, 10); }
  function weekday(dn) { return ((dn + 4) % 7 + 7) % 7; }
  function fmt(dn) {
    if (dn == null) return '';
    var d = toDate(dn);
    var y = String(d.getUTCFullYear());
    return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + ' ' + (fullYear ? y : y.slice(2));
  }
  function fmtLong(dn) {
    if (dn == null) return '';
    var d = toDate(dn);
    return DAYS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
  }
  function todayDn() {
    var n = new Date();
    return Math.round(Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) / 864e5);
  }
  function money(v, cur) {
    return (cur ? cur + ' ' : '') + Math.round(v || 0).toLocaleString();
  }
  var numFmts = {};
  function num(v, dp) {
    var n = +v || 0, d = dp == null ? 1 : dp;
    if (typeof Intl !== 'undefined' && Intl.NumberFormat && d >= 0 && d <= 20 && d === (d | 0)) {
      var fmt = numFmts[d];
      if (!fmt) fmt = numFmts[d] = new Intl.NumberFormat(undefined, { maximumFractionDigits: d });
      return fmt.format(n);
    }
    return n.toLocaleString(undefined, { maximumFractionDigits: d });
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function download(name, content, type) {
    var blob = content instanceof Blob ? content : new Blob([content], { type: type || 'text/plain' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function slug(s) { return (s || 'project').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'project'; }

  return {
    MONTHS: MONTHS, DAYS: DAYS, MIN_YEAR: MIN_YEAR, MAX_YEAR: MAX_YEAR, parseDate: parseDate, toDate: toDate, iso: iso, weekday: weekday,
    fmt: fmt, fmtLong: fmtLong, setFullYear: setFullYear, todayDn: todayDn, money: money, num: num, esc: esc, clone: clone,
    download: download, slug: slug
  };
})();

/* ---------- working-day calendar (the project's working week, minus holidays) ---------- */

OP.DEFAULT_WEEK = [1, 2, 3, 4, 5];

// workDays are weekday numbers, 0 = Sunday ... 6 = Saturday. An empty or invalid list falls back to Monday to Friday.
OP.Calendar = function (startDn, holidays, workDays) {
  var hol = null, wdMask = 0, i, d;
  var wdList = workDays && workDays.length ? workDays : OP.DEFAULT_WEEK;
  for (i = 0; i < wdList.length; i++) {
    d = wdList[i];
    if (typeof d === 'number') {
      if (d >= 0 && d <= 6 && d === (d | 0)) wdMask |= 1 << d;
    } else if (typeof d === 'string' && d.length === 1) {
      var wc = d.charCodeAt(0) - 48;
      if (wc >= 0 && wc <= 6) wdMask |= 1 << wc;
    }
  }
  if (holidays && holidays.length) {
    for (i = 0; i < holidays.length; i++) {
      d = OP.util.parseDate(holidays[i]);
      if (d != null) {
        if (!hol) hol = {};
        hol[d] = true;
      }
    }
  }
  this._wdMask = wdMask;
  this._hol = hol;
  this.isWorking = hol
    ? function (dn) { return ((wdMask & (1 << (((dn + 4) % 7 + 7) % 7))) !== 0) && !hol[dn]; }
    : function (dn) { return (wdMask & (1 << (((dn + 4) % 7 + 7) % 7))) !== 0; };
  var first = startDn;
  var guard = 0;
  while (!this.isWorking(first) && guard++ < 3660) first++;
  this.first = first;
  this.days = [first];
};
OP.Calendar.prototype.date = function (n) {
  n = Math.max(0, Math.floor(n));
  var days = this.days;
  if (n < days.length) return days[n];
  var wdMask = this._wdMask, hol = this._hol;
  var d = days[days.length - 1];
  while (days.length <= n) {
    d++;
    while (((wdMask & (1 << (((d + 4) % 7 + 7) % 7))) === 0) || (hol && hol[d])) d++;
    days.push(d);
  }
  return days[n];
};
// Index of the first working day on or after the given date.
OP.Calendar.prototype.indexOf = function (dn) {
  if (dn <= this.first) return 0;
  var days = this.days, last = days.length - 1, lo, hi;
  if (dn <= days[last]) {
    lo = 0;
    hi = last;
  } else {
    lo = last + 1;
    hi = last > 0 ? last * 2 : 1;
    while (this.date(hi) < dn) { lo = hi + 1; hi *= 2; }
  }
  while (lo < hi) {
    var mid = (lo + hi) >> 1;
    if (days[mid] < dn) lo = mid + 1; else hi = mid;
  }
  return lo;
};

// Early-finish index for a finish date: number of working days up to and including it.
OP.Calendar.prototype.finishIndex = function (dn) { return this.indexOf(dn + 1); };

/* ---------- project model ---------- */

OP.model = (function () {
  var LINK_TYPES = ['FS', 'SS', 'FF', 'SF'];
  var RES_TYPES = ['Manager', 'Full-time', 'Part-time', 'Supporter'];
  var RES_KINDS = ['Work', 'Material', 'Cost'];
  var CONSTRAINTS = {
    ASAP: 'As soon as possible', ALAP: 'As late as possible', SNET: 'Start no earlier than', SNLT: 'Start no later than',
    FNET: 'Finish no earlier than', FNLT: 'Finish no later than', MSO: 'Must start on', MFO: 'Must finish on'
  };
  var TASK_TYPES = { FixedUnits: 'Fixed units', FixedWork: 'Fixed work', FixedDuration: 'Fixed duration' };

  function blank() {
    var t = OP.util.todayDn();
    return {
      version: 2,
      name: 'Untitled project',
      organization: '',
      manager: '',
      status: 'Draft',
      issueDate: OP.util.iso(t),
      start: OP.util.iso(t),
      statusDate: '',
      budget: 0,
      currency: 'Rs.',
      currencyCode: '',
      hoursPerDay: 8,
      workDays: OP.DEFAULT_WEEK.slice(),
      holidays: [],
      customFields: [],
      baseline: null,
      nextUid: 1,
      tasks: [],
      resources: []
    };
  }

  // Longest duration, lag or delay in working days (about 19 years). Larger values would make the
  // scheduler build a calendar with millions of days, freeze the page and produce impossible dates.
  var MAX_DAYS = 5000;
  function limit(v) { return Math.max(-MAX_DAYS, Math.min(MAX_DAYS, v)); }

  // Keep every duration-like value within MAX_DAYS. Called when a project is loaded and after every edit.
  function clampLimits(p) {
    p.tasks.forEach(function (t) {
      t.duration = Math.max(0, Math.min(MAX_DAYS, +t.duration || 0));
      t.levelDelay = Math.max(0, Math.min(MAX_DAYS, +t.levelDelay || 0));
      (t.preds || []).forEach(function (l) { l.lag = limit(+l.lag || 0); });
      (t.splits || []).forEach(function (x) { x.at = Math.max(0, Math.min(MAX_DAYS, +x.at || 0)); x.gap = Math.max(0, Math.min(MAX_DAYS, +x.gap || 0)); });
    });
    return p;
  }

  // Comments on a task: at most 200 of 1000 characters each, with a unique id; anything malformed is dropped.
  var MAX_COMMENTS = 200, MAX_COMMENT_CHARS = 1000;
  function cleanComments(list) {
    var seen = {}, out = [];
    (Array.isArray(list) ? list : []).forEach(function (c) {
      if (!c || typeof c !== 'object' || typeof c.id !== 'string' || !c.id || seen[c.id] || typeof c.text !== 'string' || !c.text.trim()) return;
      seen[c.id] = 1;
      out.push({ id: c.id.slice(0, 40), by: String(c.by || '').slice(0, 40), at: String(c.at || '').slice(0, 30), text: c.text.slice(0, MAX_COMMENT_CHARS) });
    });
    return out.slice(-MAX_COMMENTS);
  }

  var TASK_DEFAULTS = {
    name: '', level: 1, duration: 1, milestone: false, percent: 0, notes: '', preds: [], assignments: [],
    constraint: 'ASAP', constraintDate: '', deadline: '', type: 'FixedUnits', effortDriven: true, fixedCost: 0,
    actualStart: '', actualFinish: '', splits: [], levelDelay: 0, priority: 500, custom: {}, comments: []
  };
  var RES_DEFAULTS = {
    name: '', initials: '', role: '', type: 'Full-time', kind: 'Work', materialLabel: '', maxUnits: 100, rate: 0,
    costPerUse: 0, rates: [], workDays: [1, 2, 3, 4, 5], vacations: [], reportsTo: null
  };

  function cloneDefault(v) {
    if (v == null || typeof v !== 'object') return v;
    if (Array.isArray(v)) return v.length ? v.slice() : [];
    for (var k in v) { if (Object.prototype.hasOwnProperty.call(v, k)) return JSON.parse(JSON.stringify(v)); }
    return {};
  }

  function fill(o, defs) {
    for (var k in defs) if (o[k] == null) o[k] = cloneDefault(defs[k]);
    return o;
  }

  function newTask(p, fields) {
    var t = fill({ uid: p.nextUid++ }, TASK_DEFAULTS);
    for (var k in fields) t[k] = fields[k];
    return t;
  }

  function newResource(p, fields) {
    var r = fill({ uid: p.nextUid++ }, RES_DEFAULTS);
    for (var k in fields) r[k] = fields[k];
    return r;
  }

  // Bring files from older versions up to date, fill missing fields and coerce every value to its expected type.
  function normalize(p) {
    var base = blank();
    for (var k in base) if (p[k] == null) p[k] = base[k];
    ['name', 'organization', 'manager', 'status', 'issueDate', 'start', 'statusDate', 'currency'].forEach(function (k) { p[k] = str(p[k]); });
    p.budget = Math.max(0, num(p.budget, 0));
    p.currencyCode = /^[A-Za-z]{3}$/.test(str(p.currencyCode).trim()) ? str(p.currencyCode).trim().toUpperCase() : '';
    p.hoursPerDay = Math.max(1, Math.min(24, num(p.hoursPerDay, 8)));
    p.workDays = weekDays(p.workDays);
    p.holidays = arr(p.holidays).map(str);
    p.customFields = arr(p.customFields).filter(isObj).map(function (f) {
      return { id: str(f.id), name: str(f.name), type: f.type === 'number' ? 'number' : 'text' };
    });
    p.tasks = arr(p.tasks).filter(isObj);
    p.resources = arr(p.resources).filter(isObj);
    var maxUid = 0;
    p.tasks.concat(p.resources).forEach(function (o) { maxUid = Math.max(maxUid, uidOf(o)); });
    p.nextUid = Math.max(Math.floor(num(p.nextUid, 1)), maxUid + 1);
    [p.tasks, p.resources].forEach(function (list) {
      var seen = {};
      list.forEach(function (o) {
        var u = uidOf(o);
        if (!u || seen[u]) u = p.nextUid++;
        seen[u] = true;
        o.uid = u;
      });
    });
    p.tasks.forEach(function (t) {
      if (t.snet && !t.constraintDate) { t.constraint = 'SNET'; t.constraintDate = t.snet; }
      delete t.snet;
      fill(t, TASK_DEFAULTS);
      ['name', 'notes', 'constraintDate', 'deadline', 'actualStart', 'actualFinish'].forEach(function (k) { t[k] = str(t[k]); });
      t.level = Math.max(1, Math.floor(num(t.level, 1)));
      t.duration = Math.max(0, num(t.duration, 1));
      t.milestone = !!t.milestone;
      t.percent = Math.max(0, Math.min(100, num(t.percent, 0)));
      t.effortDriven = !!t.effortDriven;
      t.comments = cleanComments(t.comments);
      t.fixedCost = num(t.fixedCost, 0);
      t.levelDelay = Math.max(0, num(t.levelDelay, 0));
      t.priority = Math.max(0, Math.min(1000, num(t.priority, 500)));
      if (!CONSTRAINTS[t.constraint]) t.constraint = 'ASAP';
      if (!TASK_TYPES[t.type]) t.type = 'FixedUnits';
      t.preds = arr(t.preds).filter(isObj).map(function (l) {
        return { uid: uidOf(l), type: LINK_TYPES.indexOf(l.type) >= 0 ? l.type : 'FS', lag: num(l.lag, 0) };
      }).filter(function (l) { return l.uid; });
      t.assignments = arr(t.assignments).filter(isObj).map(function (a) {
        return { res: uidOf({ uid: a.res }), units: Math.max(0, num(a.units, 0)) };
      }).filter(function (a) { return a.res; });
      t.splits = arr(t.splits).filter(isObj).map(function (x) { return { at: num(x.at, 0), gap: Math.max(0, num(x.gap, 0)) }; });
      var custom = {};
      if (isObj(t.custom)) for (var c in t.custom) {
        var v = t.custom[c];
        if (typeof v === 'string' || (typeof v === 'number' && isFinite(v))) custom[c] = v;
      }
      t.custom = custom;
    });
    p.resources.forEach(function (r) {
      fill(r, RES_DEFAULTS);
      ['name', 'initials', 'role', 'materialLabel'].forEach(function (k) { r[k] = str(r[k]); });
      if (RES_TYPES.indexOf(r.type) < 0) r.type = 'Full-time';
      if (RES_KINDS.indexOf(r.kind) < 0) r.kind = 'Work';
      r.maxUnits = Math.max(1, num(r.maxUnits, 100));
      r.rate = Math.max(0, num(r.rate, 0));
      r.costPerUse = Math.max(0, num(r.costPerUse, 0));
      r.rates = arr(r.rates).filter(isObj).map(function (e) { return { from: str(e.from), rate: Math.max(0, num(e.rate, 0)) }; });
      r.workDays = arr(r.workDays).map(Number).filter(function (d) { return d >= 0 && d <= 6 && d === Math.floor(d); });
      r.vacations = arr(r.vacations).map(str);
      r.reportsTo = uidOf({ uid: r.reportsTo }) || null;
    });
    if (!isObj(p.baseline) || !isObj(p.baseline.tasks)) p.baseline = null;
    else p.baseline.savedAt = str(p.baseline.savedAt);
    p.version = 2;
    normalizeLevels(p);
    return clampLimits(p);
  }

  // A list of distinct weekday numbers (0-6), sorted; never empty, so the calendar always has working days.
  function weekDays(v) {
    var days = arr(v).map(Number).filter(function (d) { return d >= 0 && d <= 6 && d === Math.floor(d); });
    days = days.filter(function (d, i) { return days.indexOf(d) === i; }).sort(function (a, b) { return a - b; });
    return days.length ? days : OP.DEFAULT_WEEK.slice();
  }

  function isObj(o) { return o != null && typeof o === 'object' && !Array.isArray(o); }
  function arr(v) { return Array.isArray(v) ? v : []; }
  function str(v) { return v == null ? '' : String(v); }
  function num(v, d) { v = +v; return isFinite(v) ? v : d; }
  function uidOf(o) { var u = +o.uid; return u > 0 && u === Math.floor(u) ? u : 0; }

  function isSummary(p, i) {
    return i + 1 < p.tasks.length && p.tasks[i + 1].level > p.tasks[i].level;
  }

  // Index one past the last descendant of task i.
  function subtreeEnd(p, i) {
    var lv = p.tasks[i].level, j = i + 1;
    while (j < p.tasks.length && p.tasks[j].level > lv) j++;
    return j;
  }

  function indexByUid(p) {
    var m = {};
    p.tasks.forEach(function (t, i) { m[t.uid] = i; });
    return m;
  }

  // "3, 5SS+2d, 7FF-1" -> [{uid, type, lag}] using row IDs (1-based) like MS Project.
  function parsePreds(p, text, selfUid) {
    var out = [], errors = [], seen = {};
    String(text || '').split(/[,;]/).forEach(function (part) {
      part = part.trim();
      if (!part) return;
      var m = /^(\d+)\s*(FS|SS|FF|SF)?\s*(?:([+-])\s*(\d+(?:\.\d+)?)\s*d?)?$/i.exec(part);
      if (!m) { errors.push(part); return; }
      var t = p.tasks[+m[1] - 1];
      if (!t || t.uid === selfUid) { errors.push(part); return; }
      var lag = m[3] ? (m[3] === '-' ? -1 : 1) * +m[4] : 0;
      if (Math.abs(lag) > MAX_DAYS) { errors.push(part); return; }
      // Only one link between two tasks: keep the first and report the repeats.
      if (seen[t.uid]) { errors.push(part); return; }
      seen[t.uid] = true;
      out.push({ uid: t.uid, type: (m[2] || 'FS').toUpperCase(), lag: lag });
    });
    return { preds: out, errors: errors };
  }

  function formatPreds(p, t, idx) {
    idx = idx || indexByUid(p);
    return t.preds.filter(function (l) { return idx[l.uid] != null; }).map(function (l) {
      var s = String(idx[l.uid] + 1);
      if (l.type !== 'FS' || l.lag) s += l.type;
      if (l.lag) s += (l.lag > 0 ? '+' : '') + l.lag + 'd';
      return s;
    }).join(', ');
  }

  // "5", "5d", "2w", "16h" -> working days
  function parseDuration(text, hpd) {
    var m = /^\s*(\d+(?:\.\d+)?)\s*(d|day|days|w|wk|wks|week|weeks|h|hr|hrs|hours?)?\s*$/i.exec(String(text));
    if (!m) return null;
    var v = +m[1], u = (m[2] || 'd').toLowerCase();
    if (u[0] === 'w') v *= 5;
    else if (u[0] === 'h') v /= (hpd || 8);
    v = Math.round(v * 100) / 100;
    return v > MAX_DAYS ? null : v;
  }

  function fmtDuration(d) { return OP.util.num(d, 2) + 'd'; }

  function removeTasks(p, uids) {
    var set = {};
    uids.forEach(function (u) { set[u] = true; });
    p.tasks = p.tasks.filter(function (t) { return !set[t.uid]; });
    p.tasks.forEach(function (t) { t.preds = t.preds.filter(function (l) { return !set[l.uid]; }); });
    normalizeLevels(p);
  }

  // Keep outline valid: first task level 1, no task more than one level deeper than its predecessor.
  function normalizeLevels(p) {
    var prev = 0;
    p.tasks.forEach(function (t) {
      t.level = Math.max(1, Math.min(t.level, prev + 1));
      prev = t.level;
    });
  }

  function initials(name) {
    return String(name || '').split(/\s+/).filter(Boolean).map(function (w) { return w[0]; }).join('').slice(0, 3).toUpperCase();
  }

  // Standard hourly rate in force on a given day (rate table entries override the base rate from their date).
  // The rate on day dn: the rate change with the latest date on or before dn, whatever the order
  // of the list (a plan loaded from a file or a live session can keep it unsorted), else the base rate.
  function rateOn(res, dn) {
    var rate = +res.rate || 0, latest = null;
    (res.rates || []).forEach(function (e) {
      var from = OP.util.parseDate(e.from);
      if (from != null && from <= dn && (latest == null || from >= latest)) {
        latest = from;
        rate = +e.rate || 0;
      }
    });
    return rate;
  }

  // Sum of work-resource units on a task, as a fraction (1 = one full-time person).
  function workUnits(p, t) {
    var byUid = {};
    p.resources.forEach(function (r) { byUid[r.uid] = r; });
    return t.assignments.reduce(function (a, x) {
      var r = byUid[x.res];
      return a + (r && r.kind === 'Work' ? x.units / 100 : 0);
    }, 0);
  }

  return {
    LINK_TYPES: LINK_TYPES, RES_TYPES: RES_TYPES, RES_KINDS: RES_KINDS, CONSTRAINTS: CONSTRAINTS, TASK_TYPES: TASK_TYPES,
    MAX_DAYS: MAX_DAYS, clampLimits: clampLimits, weekDays: weekDays, blank: blank, newTask: newTask, newResource: newResource, normalize: normalize,
    isSummary: isSummary, subtreeEnd: subtreeEnd, indexByUid: indexByUid, parsePreds: parsePreds,
    formatPreds: formatPreds, parseDuration: parseDuration, fmtDuration: fmtDuration,
    removeTasks: removeTasks, normalizeLevels: normalizeLevels, initials: initials, rateOn: rateOn, workUnits: workUnits
  };
})();

/* ---------- scheduler (critical path method) ---------- */

var CONSTRAINT_CODE = { ASAP: 0, ALAP: 1, SNET: 2, SNLT: 3, FNET: 4, FNLT: 5, MSO: 6, MFO: 7 };
var LINK_CODE = { FS: 0, SS: 1, FF: 2, SF: 3 };

function isExactBinaryFloat(v) {
  if (!isFinite(v)) return false;
  var a = v < 0 ? -v : v;
  if (a >= 1e9) return false;
  var s = v * 64;
  return s === Math.trunc(s);
}

// Pre-parse and sort a resource's rate table once per schedule run; duplicate dates keep the latest entry.
function compileRates(res) {
  var base = +res.rate || 0;
  var raw = res.rates;
  if (!raw || !raw.length) return { base: base, froms: null, vals: null };
  var entries = [], i, from;
  for (i = 0; i < raw.length; i++) {
    from = OP.util.parseDate(raw[i].from);
    if (from != null) entries.push({ from: from, rate: +raw[i].rate || 0, idx: i });
  }
  if (!entries.length) return { base: base, froms: null, vals: null };
  entries.sort(function (a, b) { return (a.from - b.from) || (a.idx - b.idx); });
  var froms = [], vals = [];
  for (i = 0; i < entries.length; i++) {
    if (froms.length && froms[froms.length - 1] === entries[i].from) {
      vals[vals.length - 1] = entries[i].rate;
    } else {
      froms.push(entries[i].from);
      vals.push(entries[i].rate);
    }
  }
  return { base: base, froms: froms, vals: vals };
}

function rateIndexOn(froms, dn) {
  if (dn < froms[0]) return -1;
  var lo = 0, hi = froms.length - 1;
  while (lo < hi) {
    var mid = (lo + hi + 1) >> 1;
    if (froms[mid] <= dn) lo = mid; else hi = mid - 1;
  }
  return lo;
}

// Binary search on sorted overallocated day numbers: true iff any day falls in [lo, hi).
function hasDayInRange(days, lo, hi) {
  if (lo >= hi || !days.length) return false;
  var l = 0, h = days.length;
  while (l < h) {
    var m = (l + h) >> 1;
    if (days[m] < lo) l = m + 1; else h = m;
  }
  return l < days.length && days[l] < hi;
}

// Build a fast capacity lookup for one resource against the project calendar.
function makeCapOn(cal, res) {
  var vac = null, i, d;
  var vacs = res.vacations;
  if (vacs && vacs.length) {
    for (i = 0; i < vacs.length; i++) {
      d = OP.util.parseDate(vacs[i]);
      if (d != null) {
        if (!vac) vac = {};
        vac[d] = true;
      }
    }
  }
  var wdList = res.workDays || OP.DEFAULT_WEEK, wdMask = 0;
  for (i = 0; i < wdList.length; i++) {
    d = wdList[i];
    if (typeof d === 'number') {
      if (d >= 0 && d <= 6 && d === (d | 0)) wdMask |= 1 << d;
    } else if (typeof d === 'string' && d.length === 1) {
      var wc = d.charCodeAt(0) - 48;
      if (wc >= 0 && wc <= 6) wdMask |= 1 << wc;
    }
  }
  // If every project working day is also a working day for this resource and there are no vacations,
  // capacity is constant on every working day.
  if (!vac && cal.isWorking(cal.first) && ((cal._wdMask & ~wdMask) === 0)) {
    var constFn = function () { return res.maxUnits; };
    if (typeof res.maxUnits === 'number' && res.maxUnits >= 0) constFn._constCap = res.maxUnits;
    return constFn;
  }
  if (!vac) {
    return function (day) {
      var dn = cal.date(day);
      return (wdMask & (1 << (((dn + 4) % 7 + 7) % 7))) === 0 ? 0 : res.maxUnits;
    };
  }
  return function (day) {
    var dn = cal.date(day);
    return vac[dn] || (wdMask & (1 << (((dn + 4) % 7 + 7) % 7))) === 0 ? 0 : res.maxUnits;
  };
}

// Build task outline, leaf-to-leaf dependency graph, topological order and cycle detection.
function buildGraph(p) {
  var M = OP.model, tasks = p.tasks, n = tasks.length;
  var idx = M.indexByUid(p);
  var rows = new Array(n);
  var durs = new Float64Array(n);
  var spans = new Float64Array(n);
  var allExactFloat = true;
  var i, j, k, r, t, d, g, sp, splits, s0;

  var stack = [], counters = [];
  for (i = 0; i < n; i++) {
    t = tasks[i];
    var summary = i + 1 < n && tasks[i + 1].level > t.level;
    var lv = t.level;
    while (stack.length && tasks[stack[stack.length - 1]].level >= lv) stack.pop();
    var parent = stack.length ? stack[stack.length - 1] : -1;
    counters.length = lv;
    counters[lv - 1] = (counters[lv - 1] || 0) + 1;
    r = {
      task: t, i: i, id: i + 1, summary: summary, parent: parent, children: [],
      wbs: lv === 1 ? String(counters[0]) : counters.join('.'), leaves: null
    };
    rows[i] = r;
    if (parent >= 0) rows[parent].children.push(i);
    stack.push(i);

    d = t.milestone ? 0 : Math.max(0, +t.duration || 0);
    g = 0;
    splits = t.splits;
    if (splits && splits.length) {
      for (j = 0; j < splits.length; j++) {
        s0 = splits[j];
        if (s0.at > 0 && s0.at < d) {
          var gv = Math.max(0, +s0.gap || 0);
          g += gv;
          if (allExactFloat && (!isExactBinaryFloat(s0.at) || !isExactBinaryFloat(gv))) allExactFloat = false;
        }
      }
    }
    sp = d + g;
    durs[i] = d;
    spans[i] = sp;
    if (allExactFloat && (!isExactBinaryFloat(d) || !isExactBinaryFloat(sp))) allExactFloat = false;
  }

  for (i = n - 1; i >= 0; i--) {
    var r0 = rows[i];
    if (!r0.summary) {
      r0.leaves = [i];
    } else {
      var out = [];
      for (j = 0; j < r0.children.length; j++) {
        var cl = rows[r0.children[j]].leaves;
        for (k = 0; k < cl.length; k++) out.push(cl[k]);
      }
      r0.leaves = out;
    }
  }

  function isAncestor(a, b) {
    for (var q = rows[b].parent; q >= 0; q = rows[q].parent) if (q === a) return true;
    return false;
  }

  // Expand links on summary tasks into leaf-to-leaf edges.
  var edges = [], edgeTypes = [], seen = {};
  for (i = 0; i < n; i++) {
    r = rows[i];
    var tp = r.task.preds;
    if (!tp || !tp.length) continue;
    for (j = 0; j < tp.length; j++) {
      var l = tp[j];
      var pi = idx[l.uid];
      if (pi == null || pi === i || isAncestor(pi, i) || isAncestor(i, pi)) continue;
      var lag = +l.lag || 0;
      if (allExactFloat && !isExactBinaryFloat(lag)) allExactFloat = false;
      var lCode = LINK_CODE[l.type];
      if (lCode == null) lCode = 3;
      var fromLeaves = rows[pi].leaves, toLeaves = r.leaves;
      for (var fi = 0; fi < fromLeaves.length; fi++) {
        var a = fromLeaves[fi];
        for (var ti = 0; ti < toLeaves.length; ti++) {
          var b = toLeaves[ti];
          if (a === b) continue;
          var key = a + '>' + b + l.type + l.lag;
          if (seen[key]) continue;
          seen[key] = true;
          edges.push({ from: a, to: b, type: l.type, lag: lag });
          edgeTypes.push(lCode);
        }
      }
    }
  }

  var leaves = [];
  var preds = new Array(n);
  var succs = new Array(n);
  var indeg = new Int32Array(n);
  for (i = 0; i < n; i++) {
    if (!rows[i].summary) {
      leaves.push(i);
      preds[i] = [];
      succs[i] = [];
    }
  }
  for (i = 0; i < edges.length; i++) {
    var e = edges[i];
    var ie = { from: e.from, to: e.to, type: edgeTypes[i], lag: e.lag };
    preds[e.to].push(ie);
    succs[e.from].push(ie);
    indeg[e.to]++;
  }

  // Topological order (Kahn) using a head index; anything left over is part of, or downstream of, a dependency loop.
  var order = [];
  var queue = [];
  for (i = 0; i < leaves.length; i++) {
    var lf = leaves[i];
    if (indeg[lf] === 0) queue.push(lf);
  }
  var qHead = 0;
  while (qHead < queue.length) {
    var v = queue[qHead++];
    order.push(v);
    var sv = succs[v];
    for (j = 0; j < sv.length; j++) {
      var to = sv[j].to;
      if (--indeg[to] === 0) queue.push(to);
    }
  }

  var cyclic = new Uint8Array(n);
  var stuck = [];
  for (i = 0; i < leaves.length; i++) {
    if (indeg[leaves[i]] > 0) {
      stuck.push(leaves[i]);
      cyclic[leaves[i]] = 1;
      order.push(leaves[i]);
    }
  }

  // Prune tasks that are merely downstream of a loop so only the loop itself is reported (O(V + E)).
  var cycle = [];
  if (stuck.length) {
    var onLoop = new Uint8Array(n);
    var outInLoop = new Int32Array(n);
    for (i = 0; i < stuck.length; i++) onLoop[stuck[i]] = 1;
    var pQueue = [];
    for (i = 0; i < stuck.length; i++) {
      var si = stuck[i], cnt = 0, ss = succs[si];
      for (j = 0; j < ss.length; j++) if (onLoop[ss[j].to]) cnt++;
      outInLoop[si] = cnt;
      if (cnt === 0) pQueue.push(si);
    }
    var pHead = 0;
    while (pHead < pQueue.length) {
      var u = pQueue[pHead++];
      if (!onLoop[u]) continue;
      onLoop[u] = 0;
      var pu = preds[u];
      for (j = 0; j < pu.length; j++) {
        var w = pu[j].from;
        if (onLoop[w] && --outInLoop[w] === 0) pQueue.push(w);
      }
    }
    for (i = 0; i < stuck.length; i++) if (onLoop[stuck[i]]) cycle.push(stuck[i]);
  }

  var topoPos = new Int32Array(n);
  for (i = 0; i < order.length; i++) topoPos[order[i]] = i;

  return {
    n: n, rows: rows, durs: durs, spans: spans, edges: edges, leaves: leaves,
    preds: preds, succs: succs, order: order, topoPos: topoPos,
    cyclic: cyclic, cycle: cycle, hasCycles: stuck.length > 0, allExactFloat: allExactFloat
  };
}

// Build reusable calendar, constraint indices, resource metadata and typed-array CPM buffers.
function buildContext(p, g) {
  var U = OP.util, tasks = p.tasks, n = g.n;
  var cal = new OP.Calendar(U.parseDate(p.start) || U.todayDn(), p.holidays, p.workDays);
  var resByUid = {}, capOnByUid = {};
  var i, r, t, d;
  for (i = 0; i < p.resources.length; i++) {
    r = p.resources[i];
    resByUid[r.uid] = r;
    capOnByUid[r.uid] = makeCapOn(cal, r);
  }

  var cType = new Uint8Array(n);
  var cStartIdx = new Int32Array(n);
  var cFinishIdx = new Int32Array(n);
  var aStartIdx = new Int32Array(n);
  var aFinishIdx = new Int32Array(n);
  var deadlineIdx = new Int32Array(n);
  cStartIdx.fill(-1); cFinishIdx.fill(-1); aStartIdx.fill(-1); aFinishIdx.fill(-1); deadlineIdx.fill(-1);

  for (i = 0; i < g.leaves.length; i++) {
    var li = g.leaves[i];
    t = tasks[li];
    var cc = CONSTRAINT_CODE[t.constraint];
    cType[li] = cc == null ? 0 : cc;
    if (t.constraintDate) {
      d = U.parseDate(t.constraintDate);
      if (d != null) {
        if (cc === 2 || cc === 3 || cc === 6) cStartIdx[li] = cal.indexOf(d);
        if (cc === 4 || cc === 5 || cc === 7) cFinishIdx[li] = cal.finishIndex(d);
      }
    }
    if (t.actualStart) {
      d = U.parseDate(t.actualStart);
      if (d != null) aStartIdx[li] = cal.indexOf(d);
    }
    if (t.actualFinish) {
      d = U.parseDate(t.actualFinish);
      if (d != null) aFinishIdx[li] = cal.finishIndex(d);
    }
    if (t.deadline) {
      d = U.parseDate(t.deadline);
      if (d != null) deadlineIdx[li] = cal.finishIndex(d);
    }
  }

  var alapList = [];
  for (i = g.order.length - 1; i >= 0; i--) {
    var ai = g.order[i];
    if (cType[ai] === 1 && !tasks[ai].actualStart && !g.cyclic[ai]) alapList.push(ai);
  }

  return {
    p: p, g: g, cal: cal, resByUid: resByUid, capOnByUid: capOnByUid,
    cType: cType, cStartIdx: cStartIdx, cFinishIdx: cFinishIdx,
    aStartIdx: aStartIdx, aFinishIdx: aFinishIdx, deadlineIdx: deadlineIdx,
    alapList: alapList,
    ES0: new Float64Array(n), EF0: new Float64Array(n),
    ES: new Float64Array(n), EF: new Float64Array(n),
    LS: new Float64Array(n), LF: new Float64Array(n),
    hasES: new Uint8Array(n), hasLS: new Uint8Array(n),
    conflict: null, projEF: 0, alapDirty: false,
    lfRel: null, lfBound: null, sp2: null
  };
}

// Compute split working segments relative to a task's start (for tasks without actualFinish and with duration > 0).
function relSegments(t, d) {
  var raw = t.splits;
  if (!raw || !raw.length) return [[0, d]];
  var valid = [], j, s0;
  for (j = 0; j < raw.length; j++) {
    s0 = raw[j];
    if (s0.at > 0 && s0.at < d) valid.push(s0);
  }
  if (!valid.length) return [[0, d]];
  if (valid.length > 1) valid.sort(function (x, y) { return x.at - y.at; });
  var out = [], o = 0, cur = 0;
  for (j = 0; j < valid.length; j++) {
    s0 = valid[j];
    out.push([cur, cur + (s0.at - o)]);
    cur += (s0.at - o) + (+s0.gap || 0);
    o = s0.at;
  }
  out.push([cur, cur + d - o]);
  return out;
}

// Compute working-day segments for a leaf task at its current ES/EF.
function leafSegments(tasks, durs, ES, EF, i) {
  var d = durs[i], es = ES[i], t = tasks[i];
  if (t.actualFinish || !d) return [[es, es + Math.max(EF[i] - es, 0)]];
  var raw = t.splits;
  if (!raw || !raw.length) return [[es, es + d]];
  var valid = [], j, s0;
  for (j = 0; j < raw.length; j++) {
    s0 = raw[j];
    if (s0.at > 0 && s0.at < d) valid.push(s0);
  }
  if (!valid.length) return [[es, es + d]];
  if (valid.length > 1) valid.sort(function (x, y) { return x.at - y.at; });
  var out = [], o = 0, cur = es;
  for (j = 0; j < valid.length; j++) {
    s0 = valid[j];
    out.push([cur, cur + (s0.at - o)]);
    cur += (s0.at - o) + (+s0.gap || 0);
    o = s0.at;
  }
  out.push([cur, cur + d - o]);
  return out;
}

// Run the ALAP right-shift pass over only ALAP tasks in reverse topological order.
function runAlapPass(ctx) {
  var alapList = ctx.alapList;
  var ES0 = ctx.ES0, EF0 = ctx.EF0, ES = ctx.ES, EF = ctx.EF;
  var succs = ctx.g.succs, tasks = ctx.p.tasks, projEF = ctx.projEF;
  var a, ai, j, e, asp, limit, c, sv;
  for (a = 0; a < alapList.length; a++) {
    ai = alapList[a];
    ES[ai] = ES0[ai];
    EF[ai] = EF0[ai];
  }
  for (a = 0; a < alapList.length; a++) {
    ai = alapList[a];
    asp = EF[ai] - ES[ai];
    limit = projEF;
    sv = succs[ai];
    for (j = 0; j < sv.length; j++) {
      e = sv[j];
      if (e.type === 0) c = ES[e.to] - e.lag;
      else if (e.type === 1) c = ES[e.to] - e.lag + asp;
      else if (e.type === 2) c = EF[e.to] - e.lag;
      else c = EF[e.to] - e.lag + asp;
      if (c < limit) limit = c;
    }
    limit -= +tasks[ai].levelDelay || 0;
    if (limit > EF[ai]) { EF[ai] = limit; ES[ai] = limit - asp; }
  }
  ctx.alapDirty = false;
}

// Full numeric CPM forward pass, backward pass and ALAP shift on typed arrays.
function runFullCpm(ctx, recordConflict) {
  var M = OP.model, g = ctx.g, tasks = ctx.p.tasks;
  var order = g.order, preds = g.preds, succs = g.succs, cyclic = g.cyclic, spans = g.spans;
  var cType = ctx.cType, cStartIdx = ctx.cStartIdx, cFinishIdx = ctx.cFinishIdx;
  var aStartIdx = ctx.aStartIdx, aFinishIdx = ctx.aFinishIdx, deadlineIdx = ctx.deadlineIdx;
  var ES0 = ctx.ES0, EF0 = ctx.EF0, ES = ctx.ES, EF = ctx.EF, LS = ctx.LS, LF = ctx.LF;
  var hasES = ctx.hasES, hasLS = ctx.hasLS;
  var conflict = recordConflict ? new Array(g.n) : null;
  hasES.fill(0);
  hasLS.fill(0);

  var k, i, j, t, sp, es, ef, fromLinks, ct, cd, pv, sv, e, ls, lf, c, sp2, projEF = 0;

  // Forward pass: early start / early finish in working-day units from project start.
  for (k = 0; k < order.length; k++) {
    i = order[k];
    t = tasks[i];
    sp = spans[i];
    es = 0;
    pv = preds[i];
    for (j = 0; j < pv.length; j++) {
      e = pv[j];
      if (cyclic[i] && cyclic[e.from]) continue;
      if (!hasES[e.from]) continue;
      if (e.type === 0) ls = EF0[e.from] + e.lag;
      else if (e.type === 1) ls = ES0[e.from] + e.lag;
      else if (e.type === 2) ls = EF0[e.from] + e.lag - sp;
      else ls = ES0[e.from] + e.lag - sp;
      if (ls > es) es = ls;
    }
    fromLinks = es;
    ct = cType[i];
    if (ct >= 2) {
      if (ct === 2 && (cd = cStartIdx[i]) >= 0) { if (cd > es) es = cd; }
      else if (ct === 4 && (cd = cFinishIdx[i]) >= 0) { if (cd - sp > es) es = cd - sp; }
      else if (ct === 6 && (cd = cStartIdx[i]) >= 0) es = cd;
      else if (ct === 7 && (cd = cFinishIdx[i]) >= 0) es = cd - sp;
    }
    if (recordConflict && es < fromLinks - 1e-9) {
      conflict[i] = 'The ' + M.CONSTRAINTS[t.constraint] + ' date is earlier than its predecessors allow';
    }
    es = (es > 0 ? es : 0) + (ct === 1 ? 0 : (+t.levelDelay || 0));
    if ((cd = aStartIdx[i]) >= 0) es = cd;
    ef = es + sp;
    if ((cd = aFinishIdx[i]) >= 0) {
      var minEf = es + (sp ? 1 : 0);
      ef = cd > minEf ? cd : minEf;
    }
    ES0[i] = es; EF0[i] = ef;
    ES[i] = es; EF[i] = ef;
    hasES[i] = 1;
    if (ef > projEF) projEF = ef;
  }
  ctx.projEF = projEF;
  ctx.conflict = conflict;

  // Backward pass: late start / late finish (constraints and deadlines can only pull late dates earlier).
  for (k = order.length - 1; k >= 0; k--) {
    i = order[k];
    sp2 = EF0[i] - ES0[i];
    lf = projEF;
    sv = succs[i];
    for (j = 0; j < sv.length; j++) {
      e = sv[j];
      if (!hasLS[e.to]) continue;
      if (e.type === 0) c = LS[e.to] - e.lag;
      else if (e.type === 1) c = LS[e.to] - e.lag + sp2;
      else if (e.type === 2) c = LF[e.to] - e.lag;
      else c = LF[e.to] - e.lag + sp2;
      if (c < lf) lf = c;
    }
    ct = cType[i];
    if ((ct === 3 || ct === 6) && (cd = cStartIdx[i]) >= 0 && cd + sp2 < lf) lf = cd + sp2;
    if ((ct === 5 || ct === 7) && (cd = cFinishIdx[i]) >= 0 && cd < lf) lf = cd;
    if ((cd = deadlineIdx[i]) >= 0 && cd < lf) lf = cd;
    LF[i] = lf;
    LS[i] = lf - sp2;
    hasLS[i] = 1;
  }

  // As-late-as-possible tasks move right as far as their successors' early dates allow.
  if (ctx.alapList.length) runAlapPass(ctx);
  else ctx.alapDirty = false;
}

// Decompose backward-pass late finish into LF[i] = min(projEF + lfRel[i], lfBound[i]),
// which stays exact for any projEF as long as task spans (EF0 - ES0) do not change.
function computeTropicalBounds(ctx) {
  var g = ctx.g, n = g.n, order = g.order, succs = g.succs;
  var cType = ctx.cType, cStartIdx = ctx.cStartIdx, cFinishIdx = ctx.cFinishIdx, deadlineIdx = ctx.deadlineIdx;
  var ES0 = ctx.ES0, EF0 = ctx.EF0;
  var lfRel = ctx.lfRel || new Float64Array(n);
  var lsRel = new Float64Array(n);
  var lfBound = ctx.lfBound || new Float64Array(n);
  var lsBound = new Float64Array(n);
  var sp2 = ctx.sp2 || new Float64Array(n);
  var seen = new Uint8Array(n);
  var k, i, j, sv, e, s, rLf, bLf, c, ct, cd;

  for (k = order.length - 1; k >= 0; k--) {
    i = order[k];
    s = EF0[i] - ES0[i];
    sp2[i] = s;
    rLf = 0;
    bLf = Infinity;
    sv = succs[i];
    for (j = 0; j < sv.length; j++) {
      e = sv[j];
      if (!seen[e.to]) continue;
      if (e.type === 0) { c = lsRel[e.to] - e.lag; if (c < rLf) rLf = c; c = lsBound[e.to] - e.lag; if (c < bLf) bLf = c; }
      else if (e.type === 1) { c = lsRel[e.to] - e.lag + s; if (c < rLf) rLf = c; c = lsBound[e.to] - e.lag + s; if (c < bLf) bLf = c; }
      else if (e.type === 2) { c = lfRel[e.to] - e.lag; if (c < rLf) rLf = c; c = lfBound[e.to] - e.lag; if (c < bLf) bLf = c; }
      else { c = lfRel[e.to] - e.lag + s; if (c < rLf) rLf = c; c = lfBound[e.to] - e.lag + s; if (c < bLf) bLf = c; }
    }
    ct = cType[i];
    if ((ct === 3 || ct === 6) && (cd = cStartIdx[i]) >= 0 && cd + s < bLf) bLf = cd + s;
    if ((ct === 5 || ct === 7) && (cd = cFinishIdx[i]) >= 0 && cd < bLf) bLf = cd;
    if ((cd = deadlineIdx[i]) >= 0 && cd < bLf) bLf = cd;
    lfRel[i] = rLf;
    lsRel[i] = rLf - s;
    lfBound[i] = bLf;
    lsBound[i] = bLf - s;
    seen[i] = 1;
  }
  ctx.lfRel = lfRel;
  ctx.lfBound = lfBound;
  ctx.sp2 = sp2;
}

OP.schedule = function (p, opts) {
  var U = OP.util;
  var g = buildGraph(p);
  if (opts && opts.cycleOnly) return { cycle: g.cycle.map(function (i) { return i + 1; }) };

  var ctx = buildContext(p, g);
  runFullCpm(ctx, true);

  var tasks = p.tasks, n = g.n, rows = g.rows, leaves = g.leaves, durs = g.durs;
  var cal = ctx.cal, resByUid = ctx.resByUid, hpd = +p.hoursPerDay || 8;
  var ES0 = ctx.ES0, ES = ctx.ES, EF = ctx.EF, LS = ctx.LS, LF = ctx.LF;
  var succs = g.succs, cyclic = g.cyclic, conflict = ctx.conflict, projEF = ctx.projEF;
  var i, j, k, r, t, e, sv, fs, c;

  // Free slack: how far a task can slip without delaying any successor.
  var FS = new Float64Array(n);
  for (i = 0; i < leaves.length; i++) {
    var li = leaves[i];
    fs = projEF - EF[li];
    sv = succs[li];
    for (j = 0; j < sv.length; j++) {
      e = sv[j];
      if (e.type === 0) c = ES[e.to] - e.lag - EF[li];
      else if (e.type === 1) c = ES[e.to] - e.lag - ES[li];
      else if (e.type === 2) c = EF[e.to] - e.lag - EF[li];
      else c = EF[e.to] - e.lag - ES[li];
      if (c < fs) fs = c;
    }
    FS[li] = fs > 0 ? fs : 0;
  }

  // Resource loading and cost (with pre-parsed, sorted rate tables).
  var status = U.parseDate(p.statusDate) || U.todayDn();
  var statusIdx = cal.finishIndex(status);
  var load = {}, contrib = {}, agg = {}, dayCost = {}, rateTables = {};
  for (i = 0; i < p.resources.length; i++) {
    var res0 = p.resources[i];
    load[res0.uid] = {};
    contrib[res0.uid] = {};
    agg[res0.uid] = { work: 0, cost: 0, qty: 0 };
    if (res0.kind !== 'Cost' && res0.kind !== 'Material') rateTables[res0.uid] = compileRates(res0);
  }
  function addDayCost(day, v) { dayCost[day] = (dayCost[day] || 0) + v; }

  var base = p.baseline && p.baseline.tasks || null;
  var baseStartDns = base ? new Int32Array(n) : null;
  var baseFinishDns = base ? new Int32Array(n) : null;
  var hasBaseDates = base ? new Uint8Array(n) : null;

  for (i = 0; i < n; i++) {
    r = rows[i];
    t = r.task;
    if (!r.summary) {
      r.es = ES[i]; r.ef = EF[i]; r.ls = LS[i]; r.lf = LF[i]; r.freeSlack = FS[i]; r.esEarly = ES0[i];
    } else {
      r.es = undefined; r.ef = undefined; r.ls = undefined; r.lf = undefined; r.freeSlack = undefined; r.esEarly = undefined;
    }
    r.cost = 0; r.work = 0; r.cyclic = !!cyclic[i]; r.conflict = conflict[i] || '';
    r.material = {};
    if (r.summary) continue;

    var segs = leafSegments(tasks, durs, ES, EF, i);
    r.segs = segs;
    var d = durs[i], flat = +t.fixedCost || 0;
    var assigns = t.assignments;
    for (j = 0; j < assigns.length; j++) {
      var as = assigns[j];
      var res = resByUid[as.res], ag = agg[as.res];
      if (!res) continue;
      if (res.kind === 'Cost') { flat += +as.units || 0; ag.cost += +as.units || 0; continue; }
      var once = +res.costPerUse || 0;
      if (res.kind === 'Material') {
        once += (+as.units || 0) * (+res.rate || 0);
        ag.qty += +as.units || 0;
        r.material[res.uid] = (r.material[res.uid] || 0) + (+as.units || 0);
      }
      flat += once;
      ag.cost += once;
      if (res.kind === 'Material') continue;
      var perDay = as.units / 100 * hpd;
      r.work += perDay * d;
      ag.work += perDay * d;
      var rt = rateTables[res.uid], froms = rt.froms, vals = rt.vals, baseRate = rt.base;
      var resLoad = load[res.uid], resContrib = contrib[res.uid];
      for (k = 0; k < segs.length; k++) {
        var sg = segs[k];
        var dStart = Math.floor(sg[0]), dEnd = Math.ceil(sg[1]);
        if (dStart >= dEnd) continue;
        var rp = froms ? rateIndexOn(froms, cal.date(dStart)) : -1;
        for (var day = dStart; day < dEnd; day++) {
          var frac = Math.min(sg[1], day + 1) - Math.max(sg[0], day);
          if (frac <= 0) continue;
          resLoad[day] = (resLoad[day] || 0) + as.units * frac;
          (resContrib[day] = resContrib[day] || []).push(i);
          var rate = baseRate;
          if (froms) {
            var dn = cal.date(day);
            while (rp + 1 < froms.length && froms[rp + 1] <= dn) rp++;
            if (rp >= 0) rate = vals[rp];
          }
          var dc = perDay * frac * rate;
          r.cost += dc;
          ag.cost += dc;
          addDayCost(day, dc);
        }
      }
    }
    r.cost += flat;
    // Fixed, per-use, material and cost-resource amounts are spread over the days actually worked.
    var worked = 0;
    for (k = 0; k < segs.length; k++) worked += Math.max(0, segs[k][1] - segs[k][0]);
    if (flat && !worked) addDayCost(Math.floor(r.es), flat);
    else if (flat) {
      for (k = 0; k < segs.length; k++) {
        var sg2 = segs[k];
        for (var day2 = Math.floor(sg2[0]); day2 < Math.ceil(sg2[1]); day2++) {
          var frac2 = Math.min(sg2[1], day2 + 1) - Math.max(sg2[0], day2);
          if (frac2 > 0) addDayCost(day2, flat * frac2 / worked);
        }
      }
    }
    // Tracking: actual cost follows % complete; earned value needs a baseline.
    var pct = Math.max(0, Math.min(100, +t.percent || 0)) / 100;
    r.actualCost = r.cost * pct;
    r.actualWork = r.work * pct;
    var sp = r.ef - r.es;
    var expected = sp > 0 ? Math.max(0, Math.min(1, (statusIdx - r.es) / sp)) : (statusIdx >= r.es ? 1 : 0);
    r.late = !!(p.statusDate || base) && pct < expected - 1e-9;
    var b = base && base[t.uid];
    if (b) {
      var bsDn = U.parseDate(b.start), bfDn = U.parseDate(b.finish);
      if (bsDn != null && bfDn != null) {
        baseStartDns[i] = bsDn;
        baseFinishDns[i] = bfDn;
        hasBaseDates[i] = 1;
      }
      var bes = bsDn == null ? null : cal.indexOf(bsDn);
      var bef = b.duration ? (bfDn == null ? null : cal.finishIndex(bfDn)) : bes;
      var bsp = bef - bes;
      r.bcws = b.cost * (bsp > 0 ? Math.max(0, Math.min(1, (statusIdx - bes) / bsp)) : (statusIdx >= bes ? 1 : 0));
      r.bcwp = b.cost * pct;
    } else { r.bcws = 0; r.bcwp = 0; }
    r.acwp = r.actualCost;
  }

  // Roll up summaries (children come after parents, so walk backwards).
  for (var s = n - 1; s >= 0; s--) {
    var sr = rows[s];
    if (!sr.summary) continue;
    sr.es = Infinity; sr.ef = -Infinity; sr.ls = Infinity; sr.lf = -Infinity;
    sr.actualCost = 0; sr.actualWork = 0; sr.bcws = 0; sr.bcwp = 0; sr.acwp = 0; sr.late = false;
    sr.cost = +sr.task.fixedCost || 0;
    for (j = 0; j < sr.children.length; j++) {
      var cr = rows[sr.children[j]];
      if (cr.es < sr.es) sr.es = cr.es;
      if (cr.ef > sr.ef) sr.ef = cr.ef;
      if (cr.ls < sr.ls) sr.ls = cr.ls;
      if (cr.lf > sr.lf) sr.lf = cr.lf;
      sr.cost += cr.cost; sr.work += cr.work; sr.actualCost += cr.actualCost; sr.actualWork += cr.actualWork;
      sr.bcws += cr.bcws; sr.bcwp += cr.bcwp; sr.acwp += cr.acwp;
      sr.late = sr.late || cr.late;
    }
    sr.freeSlack = 0;
  }

  function formatAssign(a, res) {
    if (!res) return '';
    var label = res.initials || res.name;
    if (res.kind === 'Material') return label + ' [' + U.num(a.units) + (res.materialLabel ? ' ' + res.materialLabel : '') + ']';
    if (res.kind === 'Cost') return label;
    return label + (a.units !== 100 ? ' [' + a.units + '%]' : '');
  }
  var totalCost = 0, totalWork = 0;
  for (i = 0; i < n; i++) {
    r = rows[i];
    t = r.task;
    r.duration = r.summary ? r.ef - r.es : durs[i];
    if (r.summary) {
      var minSl = Infinity;
      for (j = 0; j < r.leaves.length; j++) {
        var lfIdx = r.leaves[j], sl = LS[lfIdx] - ES[lfIdx];
        if (sl < minSl) minSl = sl;
      }
      r.slack = minSl;
    } else {
      r.slack = r.ls - r.es;
    }
    r.critical = r.slack <= 1e-9;
    r.milestone = !r.summary && r.duration === 0;
    r.startDn = r.milestone && r.es > 0 ? cal.date(Math.ceil(r.es) - 1) : cal.date(r.es);
    r.finishDn = r.ef - r.es > 0 ? cal.date(Math.ceil(r.ef) - 1) : r.startDn;
    if (r.summary) {
      var tot = 0, done = 0;
      for (j = 0; j < r.leaves.length; j++) {
        var ld = durs[r.leaves[j]] || 0;
        tot += ld;
        done += ld * (+tasks[r.leaves[j]].percent || 0) / 100;
      }
      r.percent = tot ? Math.round(done / tot * 100) : 0;
    } else {
      r.percent = +t.percent || 0;
    }
    if (!r.summary) { totalCost += r.cost; totalWork += r.work; } else totalCost += +t.fixedCost || 0;
    var dl = U.parseDate(t.deadline);
    r.missedDeadline = dl != null && r.finishDn > dl;
    var b2 = base && base[t.uid];
    if (b2) {
      var bs2, bf2;
      if (hasBaseDates[i]) {
        bs2 = baseStartDns[i]; bf2 = baseFinishDns[i];
      } else {
        bs2 = U.parseDate(b2.start); bf2 = U.parseDate(b2.finish);
      }
      r.base = bs2 != null && bf2 != null ? { startDn: bs2, finishDn: bf2, duration: b2.duration, cost: b2.cost, work: b2.work } : null;
    } else {
      r.base = null;
    }
    if (r.base) {
      r.startVar = cal.indexOf(r.startDn) - cal.indexOf(r.base.startDn);
      r.finishVar = cal.indexOf(r.finishDn) - cal.indexOf(r.base.finishDn);
      r.costVar = r.cost - r.base.cost;
      r.slipped = r.finishVar > 0;
    }
    var aLen = t.assignments.length;
    if (!aLen) {
      r.names = '';
    } else if (aLen === 1) {
      r.names = formatAssign(t.assignments[0], resByUid[t.assignments[0].res]);
    } else {
      var nameParts = [];
      for (j = 0; j < aLen; j++) {
        var part = formatAssign(t.assignments[j], resByUid[t.assignments[j].res]);
        if (part) nameParts.push(part);
      }
      r.names = nameParts.join(', ');
    }
  }

  // Resource summary: peak allocation, availability (working days, vacations) and overallocation.
  var resStats = {};
  for (i = 0; i < p.resources.length; i++) {
    var res3 = p.resources[i];
    var capOn = ctx.capOnByUid[res3.uid];
    var peak = 0, overDays = [], L = load[res3.uid], ag3 = agg[res3.uid];
    for (var dd in L) {
      if (L[dd] > peak) peak = L[dd];
      if (L[dd] > capOn(+dd) + 1e-9) overDays.push(+dd);
    }
    overDays.sort(function (x, y) { return x - y; });
    resStats[res3.uid] = { peak: peak, overDays: overDays, over: overDays.length > 0, work: ag3.work, cost: ag3.cost, qty: ag3.qty, capOn: capOn };
  }
  for (i = 0; i < n; i++) {
    r = rows[i];
    var isOver = false;
    if (!r.summary) {
      var ra = r.task.assignments, rsegs = r.segs;
      for (j = 0; j < ra.length && !isOver; j++) {
        var st = resStats[ra[j].res];
        if (!st || !st.over) continue;
        for (k = 0; k < rsegs.length; k++) {
          if (hasDayInRange(st.overDays, Math.floor(rsegs[k][0]), Math.ceil(rsegs[k][1]))) {
            isOver = true;
            break;
          }
        }
      }
    }
    r.over = isOver;
  }

  // Project-level earned value.
  var ev = { bac: 0, bcws: 0, bcwp: 0, acwp: 0 };
  for (i = 0; i < n; i++) {
    r = rows[i];
    if (r.summary) continue;
    ev.bcws += r.bcws; ev.bcwp += r.bcwp; ev.acwp += r.acwp;
    if (r.base) ev.bac += r.base.cost;
  }
  ev.sv = ev.bcwp - ev.bcws; ev.cv = ev.bcwp - ev.acwp;
  ev.spi = ev.bcws ? ev.bcwp / ev.bcws : null;
  ev.cpi = ev.acwp ? ev.bcwp / ev.acwp : null;
  ev.eac = ev.cpi ? ev.bac / ev.cpi : totalCost;
  ev.vac = ev.bac - ev.eac;

  var hasTasks = leaves.length > 0;
  return {
    rows: rows, edges: g.edges, cal: cal, load: load, contrib: contrib, resStats: resStats, ev: ev, dayCost: dayCost,
    cycle: g.cycle.map(function (ci) { return ci + 1; }),
    duration: projEF,
    statusDn: status,
    startDn: cal.date(0),
    finishDn: hasTasks ? (projEF > 0 ? cal.date(Math.ceil(projEF) - 1) : cal.date(0)) : cal.date(0),
    totalCost: totalCost, totalWork: totalWork
  };
};

/* ---------- baseline and resource leveling ---------- */

OP.setBaseline = function (p) {
  var s = OP.schedule(p), U = OP.util, tasks = {};
  s.rows.forEach(function (r) {
    tasks[r.task.uid] = { start: U.iso(r.startDn), finish: U.iso(r.finishDn), duration: r.duration, cost: r.cost, work: r.work };
  });
  p.baseline = { savedAt: new Date().toISOString(), tasks: tasks };
};

// Binary min-heap helpers for incremental propagation and dynamic-slack ready selection.
function heapPush(h, item, less) {
  var i = h.length;
  h.push(item);
  while (i > 0) {
    var p = (i - 1) >> 1;
    if (!less(item, h[p])) break;
    h[i] = h[p];
    i = p;
  }
  h[i] = item;
}

function heapPop(h, less) {
  var top = h[0];
  var last = h.pop();
  var len = h.length;
  if (len > 0) {
    var i = 0;
    while (true) {
      var l = (i << 1) + 1;
      if (l >= len) break;
      var r = l + 1;
      var best = r < len && less(h[r], h[l]) ? r : l;
      if (!less(h[best], last)) break;
      h[i] = h[best];
      i = best;
    }
    h[i] = last;
  }
  return top;
}

// Propagate a non-ALAP levelDelay increase forward through only reachable downstream nodes.
function propagateForward(ctx, startNode, propHeap, inProp) {
  var g = ctx.g, tasks = ctx.p.tasks;
  var preds = g.preds, succs = g.succs, spans = g.spans, topoPos = g.topoPos;
  var cType = ctx.cType, cStartIdx = ctx.cStartIdx, cFinishIdx = ctx.cFinishIdx;
  var aStartIdx = ctx.aStartIdx, aFinishIdx = ctx.aFinishIdx;
  var ES0 = ctx.ES0, EF0 = ctx.EF0, ES = ctx.ES, EF = ctx.EF;
  var lessTopo = function (a, b) { return topoPos[a] < topoPos[b]; };

  propHeap.length = 0;
  inProp[startNode] = 1;
  heapPush(propHeap, startNode, lessTopo);

  var anyChanged = false, projEFChanged = false, sp2Changed = false;
  var v, j, e, pv, sv, sp, es, ef, ls, ct, cd, oldEs, oldEf;

  while (propHeap.length) {
    v = heapPop(propHeap, lessTopo);
    inProp[v] = 0;
    sp = spans[v];
    es = 0;
    pv = preds[v];
    for (j = 0; j < pv.length; j++) {
      e = pv[j];
      if (e.type === 0) ls = EF0[e.from] + e.lag;
      else if (e.type === 1) ls = ES0[e.from] + e.lag;
      else if (e.type === 2) ls = EF0[e.from] + e.lag - sp;
      else ls = ES0[e.from] + e.lag - sp;
      if (ls > es) es = ls;
    }
    ct = cType[v];
    if (ct >= 2) {
      if (ct === 2 && (cd = cStartIdx[v]) >= 0) { if (cd > es) es = cd; }
      else if (ct === 4 && (cd = cFinishIdx[v]) >= 0) { if (cd - sp > es) es = cd - sp; }
      else if (ct === 6 && (cd = cStartIdx[v]) >= 0) es = cd;
      else if (ct === 7 && (cd = cFinishIdx[v]) >= 0) es = cd - sp;
    }
    es = (es > 0 ? es : 0) + (ct === 1 ? 0 : (+tasks[v].levelDelay || 0));
    if ((cd = aStartIdx[v]) >= 0) es = cd;
    ef = es + sp;
    if ((cd = aFinishIdx[v]) >= 0) {
      var minEf = es + (sp ? 1 : 0);
      ef = cd > minEf ? cd : minEf;
    }
    oldEs = ES0[v];
    oldEf = EF0[v];
    if (es !== oldEs || ef !== oldEf) {
      anyChanged = true;
      if ((ef - es) !== (oldEf - oldEs)) sp2Changed = true;
      ES0[v] = es; EF0[v] = ef;
      if (ct !== 1 || tasks[v].actualStart) { ES[v] = es; EF[v] = ef; }
      if (ef > ctx.projEF) { ctx.projEF = ef; projEFChanged = true; }
      sv = succs[v];
      for (j = 0; j < sv.length; j++) {
        var to = sv[j].to;
        if (!inProp[to]) {
          inProp[to] = 1;
          heapPush(propHeap, to, lessTopo);
        }
      }
    }
  }
  if (anyChanged && ctx.alapList.length) ctx.alapDirty = true;
  return { projEFChanged: projEFChanged, sp2Changed: sp2Changed };
}

// Check which resources are still overallocated without running full cost/EV/WBS scheduling.
function findOverResources(p, ctx, workResMap, workCapOns, workConstCap, capCaches, workNames, workResObjs, staticRel) {
  if (ctx.alapDirty) runAlapPass(ctx);
  var numWork = workCapOns.length;
  if (!numWork) return [];
  var tasks = p.tasks, leaves = ctx.g.leaves, durs = ctx.g.durs, ES = ctx.ES, EF = ctx.EF;
  var initLen = Math.max(256, Math.ceil(ctx.projEF) + 64);
  var loads = new Array(numWork), maxDay = new Int32Array(numWork);
  var seenDay = new Array(numWork);
  var i, j, k, ri;
  for (i = 0; i < numWork; i++) {
    loads[i] = new Float64Array(initLen);
    maxDay[i] = -1;
    seenDay[i] = workConstCap[i] >= 0 ? null : new Uint8Array(initLen);
  }

  for (i = 0; i < leaves.length; i++) {
    var li = leaves[i], assigns = tasks[li].assignments;
    if (!assigns.length) continue;
    var rel = staticRel[li], es = ES[li], dynSegs = null;
    for (j = 0; j < assigns.length; j++) {
      var as = assigns[j];
      ri = workResMap[as.res];
      if (ri == null) continue;
      if (!rel && !dynSegs) dynSegs = leafSegments(tasks, durs, ES, EF, li);
      var segCount = rel ? rel.length : dynSegs.length;
      for (k = 0; k < segCount; k++) {
        var s0 = rel ? es + rel[k][0] : dynSegs[k][0];
        var s1 = rel ? es + rel[k][1] : dynSegs[k][1];
        var dStart = Math.floor(s0), dEnd = Math.ceil(s1);
        if (dStart >= dEnd) continue;
        var L = ensureFloatBuf(loads, ri, dEnd, 0);
        var SD = seenDay[ri];
        if (SD && dEnd >= SD.length) {
          var nextSD = new Uint8Array(L.length);
          nextSD.set(SD);
          seenDay[ri] = SD = nextSD;
        }
        for (var d = dStart; d < dEnd; d++) {
          var frac = Math.min(s1, d + 1) - Math.max(s0, d);
          if (frac > 0 && d >= 0) {
            L[d] += as.units * frac;
            if (SD) SD[d] = 1;
            if (d > maxDay[ri]) maxDay[ri] = d;
          }
        }
      }
    }
  }

  var left = [];
  for (i = 0; i < numWork; i++) {
    var md = maxDay[i];
    if (md < 0) continue;
    var L2 = loads[i], cCap = workConstCap[i];
    if (cCap >= 0) {
      var lim = cCap + 1e-9;
      for (j = 0; j <= md; j++) if (L2[j] > lim) { left.push(workNames[i]); break; }
    } else {
      var cArr = ensureFloatBuf(capCaches, i, md + 1, -1), capFn = workCapOns[i], SD2 = seenDay[i];
      var nonNeg = typeof workResObjs[i].maxUnits === 'number' && workResObjs[i].maxUnits >= 0;
      for (j = 0; j <= md; j++) {
        if (nonNeg ? L2[j] === 0 : !SD2[j]) continue;
        var cVal = cArr[j];
        if (cVal < 0) { cVal = capFn(j); cArr[j] = cVal; }
        if (L2[j] > cVal + 1e-9) { left.push(workNames[i]); break; }
      }
    }
  }
  return left;
}

// Grow a typed Float64Array buffer on demand (optional fillVal initializes the new tail).
function ensureFloatBuf(bufs, ri, need, fillVal) {
  var cur = bufs[ri];
  if (need < cur.length) return cur;
  var nextLen = cur.length || 256;
  while (nextLen <= need) nextLen <<= 1;
  var next = new Float64Array(nextLen);
  if (fillVal) next.fill(fillVal, cur.length);
  next.set(cur);
  bufs[ri] = next;
  return next;
}

// Serial resource leveling: place tasks one at a time (earliest start, then priority, then least slack)
// and delay each until every assigned person has capacity on all of its working days.
// Repeats the pass a few times because as-late-as-possible tasks can slide back into a conflict.
OP.level = function (p) {
  var i, j;
  for (i = 0; i < p.tasks.length; i++) p.tasks[i].levelDelay = 0;
  var g = buildGraph(p);
  if (!g.leaves.length) return { moved: 0, unresolved: [] };

  var ctx = buildContext(p, g);
  runFullCpm(ctx, false);

  // Precompute work resource indices, capacity caches and per-leaf assignments once across all passes.
  var workResMap = {}, workCapOns = [], workNames = [], workConstCap = [], capCaches = [], workResObjs = [];
  var initDays = Math.max(256, Math.ceil(ctx.projEF) + 64);
  for (i = 0; i < p.resources.length; i++) {
    var res = p.resources[i];
    if (res.kind !== 'Cost' && res.kind !== 'Material') {
      var capFn = ctx.capOnByUid[res.uid];
      workResMap[res.uid] = workCapOns.length;
      workCapOns.push(capFn);
      workNames.push(res.name || '(unnamed)');
      workResObjs.push(res);
      if (capFn._constCap != null) {
        workConstCap.push(capFn._constCap);
        capCaches.push(null);
      } else {
        workConstCap.push(-1);
        var cc = new Float64Array(initDays);
        cc.fill(-1);
        capCaches.push(cc);
      }
    }
  }

  var n = g.n, tasks = p.tasks, leaves = g.leaves, durs = g.durs;
  var leafWork = new Array(n);
  var leafFixed = new Uint8Array(n);
  var prio = new Float64Array(n);
  var staticRel = new Array(n);
  for (i = 0; i < leaves.length; i++) {
    var li = leaves[i], t = tasks[li];
    prio[li] = t.priority;
    leafFixed[li] = (t.actualStart || t.constraint === 'MSO' || t.constraint === 'MFO' || t.percent > 0) ? 1 : 0;
    var w = [];
    for (j = 0; j < t.assignments.length; j++) {
      var a = t.assignments[j], rObj = ctx.resByUid[a.res];
      if (rObj && rObj.kind === 'Work' && a.units <= rObj.maxUnits) {
        var riW = workResMap[a.res];
        w.push({ ri: riW, units: a.units, capOn: workCapOns[riW], constCap: workConstCap[riW] });
      }
    }
    leafWork[li] = w;
    if (!t.actualFinish && durs[li] > 0 && g.allExactFloat) {
      staticRel[li] = relSegments(t, durs[li]);
    }
  }

  ctx.fastMode = !g.hasCycles && g.allExactFloat;
  if (ctx.fastMode) computeTropicalBounds(ctx);

  var moved = {}, left = [];
  var propHeap = [], inProp = new Uint8Array(n);
  for (var pass = 0; pass < 4; pass++) {
    levelPass(p, ctx, moved, workCapOns.length, capCaches, leafWork, leafFixed, prio, staticRel, propHeap, inProp);
    left = findOverResources(p, ctx, workResMap, workCapOns, workConstCap, capCaches, workNames, workResObjs, staticRel);
    if (!left.length) break;
  }
  return { moved: Object.keys(moved).length, unresolved: left };
};

function levelPass(p, ctx, movedSet, numWork, capCaches, leafWork, leafFixed, prio, staticRel, propHeap, inProp) {
  var g = ctx.g, n = g.n, tasks = p.tasks, leaves = g.leaves, durs = g.durs;
  var preds = g.preds, succs = g.succs, cType = ctx.cType;
  var ES0 = ctx.ES0, ES = ctx.ES, EF = ctx.EF, LS = ctx.LS;

  var initLen = Math.max(256, Math.ceil(ctx.projEF) + 64);
  var usage = new Array(numWork);
  var i, j, k;
  for (i = 0; i < numWork; i++) usage[i] = new Float64Array(initLen);

  var placed = new Uint8Array(n);
  var remPreds = new Int32Array(n);
  for (i = 0; i < leaves.length; i++) remPreds[leaves[i]] = preds[leaves[i]].length;

  // Ready queues: in fastMode we split non-ALAP ready tasks into unclamped (slack = projEF + c1)
  // and clamped (slack = c2) heaps so each pop is O(log N) even as projEF grows.
  // Heap keys snapshot ES0 into readyEs on enqueue so lazy-deleted entries keep immutable keys.
  var useFast = ctx.fastMode;
  var state = new Uint8Array(n); // 0=waiting, 1=unclamped, 2=clamped, 3=placed
  var readyEs = useFast ? new Float64Array(n) : null;
  var c1 = useFast ? new Float64Array(n) : null;
  var c2 = useFast ? new Float64Array(n) : null;
  var thresh = useFast ? new Float64Array(n) : null;
  var unclampedHeap = [], clampedHeap = [], threshHeap = [];
  var readyAlap = [];
  var readyList = []; // used when !useFast (cycles, non-dyadic decimals, or dynamic actualFinish spans)

  var lessUnclamped = function (a, b) {
    var d = readyEs[a] - readyEs[b]; if (d) return d < 0;
    d = prio[b] - prio[a]; if (d) return d < 0;
    d = c1[a] - c1[b]; if (d) return d < 0;
    return a < b;
  };
  var lessClamped = function (a, b) {
    var d = readyEs[a] - readyEs[b]; if (d) return d < 0;
    d = prio[b] - prio[a]; if (d) return d < 0;
    d = c2[a] - c2[b]; if (d) return d < 0;
    return a < b;
  };
  var lessThresh = function (a, b) { return thresh[a] < thresh[b]; };

  function enqueueReadyFast(idx) {
    if (cType[idx] === 1) {
      readyAlap.push(idx);
      return;
    }
    var lfR = ctx.lfRel[idx], lfB = ctx.lfBound[idx], s2 = ctx.sp2[idx], e0 = ES0[idx];
    readyEs[idx] = e0;
    c1[idx] = lfR - s2 - e0;
    c2[idx] = lfB - s2 - e0;
    var th = lfB - lfR;
    thresh[idx] = th;
    if (ctx.projEF <= th) {
      state[idx] = 1;
      heapPush(unclampedHeap, idx, lessUnclamped);
      if (th < Infinity) heapPush(threshHeap, idx, lessThresh);
    } else {
      state[idx] = 2;
      heapPush(clampedHeap, idx, lessClamped);
    }
  }

  function flushClamped() {
    var pef = ctx.projEF;
    while (threshHeap.length && thresh[threshHeap[0]] < pef) {
      var x = heapPop(threshHeap, lessThresh);
      if (state[x] === 1) {
        state[x] = 2;
        heapPush(clampedHeap, x, lessClamped);
      }
    }
  }

  function switchToExactList() {
    useFast = false;
    ctx.fastMode = false;
    readyList.length = 0;
    for (var qi = 0; qi < leaves.length; qi++) {
      var li2 = leaves[qi];
      if (!placed[li2] && remPreds[li2] === 0) readyList.push(li2);
    }
    runFullCpm(ctx, false);
  }

  function slackOfFast(idx) {
    var lf = ctx.projEF + ctx.lfRel[idx];
    var lb = ctx.lfBound[idx];
    if (lb < lf) lf = lb;
    return (lf - ctx.sp2[idx]) - ES[idx];
  }

  for (i = 0; i < leaves.length; i++) {
    var lf0 = leaves[i];
    if (remPreds[lf0] === 0) {
      if (useFast) enqueueReadyFast(lf0);
      else readyList.push(lf0);
    }
  }

  var placedCount = 0;
  while (placedCount < leaves.length) {
    var ri = -1;
    if (useFast) {
      while (unclampedHeap.length && state[unclampedHeap[0]] !== 1) heapPop(unclampedHeap, lessUnclamped);
      while (clampedHeap.length && state[clampedHeap[0]] !== 2) heapPop(clampedHeap, lessClamped);
      if (unclampedHeap.length && clampedHeap.length) {
        var u = unclampedHeap[0], v = clampedHeap[0];
        var cmp = (ES0[u] - ES0[v]) || (prio[v] - prio[u]) || ((ctx.projEF + c1[u]) - c2[v]) || (u - v);
        ri = cmp < 0 ? heapPop(unclampedHeap, lessUnclamped) : heapPop(clampedHeap, lessClamped);
      } else if (unclampedHeap.length) {
        ri = heapPop(unclampedHeap, lessUnclamped);
      } else if (clampedHeap.length) {
        ri = heapPop(clampedHeap, lessClamped);
      } else if (readyAlap.length) {
        if (ctx.alapDirty) runAlapPass(ctx);
        var bestPos = 0, bestIdx = readyAlap[0], bestSl = slackOfFast(bestIdx);
        for (j = 1; j < readyAlap.length; j++) {
          var cand = readyAlap[j], candSl = slackOfFast(cand);
          var cmpA = (ES[cand] - ES[bestIdx]) || (prio[bestIdx] - prio[cand]) || (candSl - bestSl) || (cand - bestIdx);
          if (cmpA < 0) { bestPos = j; bestIdx = cand; bestSl = candSl; }
        }
        ri = bestIdx;
        readyAlap[bestPos] = readyAlap[readyAlap.length - 1];
        readyAlap.pop();
      }
      if (ri < 0) break;
      state[ri] = 3;
    } else {
      var list = readyList;
      var fromFallback = false;
      if (!list.length) {
        fromFallback = true;
        list = [];
        for (j = 0; j < leaves.length; j++) if (!placed[leaves[j]]) list.push(leaves[j]);
        if (!list.length) break;
      }
      var bestP = 0, bIdx = list[0], bAlap = cType[bIdx] === 1 ? 1 : 0, bSl = LS[bIdx] - ES[bIdx];
      for (j = 1; j < list.length; j++) {
        var cIdx = list[j], cAlap = cType[cIdx] === 1 ? 1 : 0, cSl = LS[cIdx] - ES[cIdx];
        var cmpE = (cAlap - bAlap) || (ES[cIdx] - ES[bIdx]) || (prio[bIdx] - prio[cIdx]) || (cSl - bSl) || (cIdx - bIdx);
        if (cmpE < 0) { bestP = j; bIdx = cIdx; bAlap = cAlap; bSl = cSl; }
      }
      ri = bIdx;
      if (!fromFallback) {
        readyList[bestP] = readyList[readyList.length - 1];
        readyList.pop();
      }
    }

    var t = tasks[ri];
    var work = leafWork[ri];
    var fixed = leafFixed[ri];
    var rEs = ES[ri];
    var alap = cType[ri] === 1;
    var dir = alap ? -1 : 1;
    var maxK = alap ? Math.floor(rEs - (ES0[ri] || 0)) : 520;
    var rel = staticRel[ri];
    if (!rel) {
      var segsR = leafSegments(tasks, durs, ES, EF, ri);
      rel = new Array(segsR.length);
      for (j = 0; j < segsR.length; j++) rel[j] = [segsR[j][0] - rEs, segsR[j][1] - rEs];
    }

    k = 0;
    if (!fixed && work.length) {
      var intSingle = rel.length === 1 && rel[0][0] === 0 && rEs === Math.floor(rEs) && rel[0][1] === Math.floor(rel[0][1]);
      if (intSingle) {
        var len = rel[0][1];
        if (len > 0) {
          while (k <= maxK) {
            var b0i = rEs + dir * k, b1i = b0i + len;
            var failDay = -1;
            for (var wi = 0; wi < work.length; wi++) {
              var aw = work[wi], wri = aw.ri, Uarr = usage[wri], uLen = Uarr.length, units = aw.units;
              var cCap = aw.constCap;
              if (cCap >= 0) {
                var lim = cCap + 1e-9;
                if (dir === 1) {
                  for (var di = b1i - 1; di >= b0i; di--) {
                    if ((di < uLen ? Uarr[di] : 0) + units > lim) { failDay = di; break; }
                  }
                } else {
                  for (var dj = b0i; dj < b1i; dj++) {
                    if ((dj < uLen ? Uarr[dj] : 0) + units > lim) { failDay = dj; break; }
                  }
                }
              } else {
                var cArr = ensureFloatBuf(capCaches, wri, b1i, -1), capFn = aw.capOn;
                if (dir === 1) {
                  for (var di2 = b1i - 1; di2 >= b0i; di2--) {
                    var cap1 = cArr[di2];
                    if (cap1 < 0) { cap1 = capFn(di2); cArr[di2] = cap1; }
                    if ((di2 < uLen ? Uarr[di2] : 0) + units > cap1 + 1e-9) { failDay = di2; break; }
                  }
                } else {
                  for (var dj2 = b0i; dj2 < b1i; dj2++) {
                    var cap2 = cArr[dj2];
                    if (cap2 < 0) { cap2 = capFn(dj2); cArr[dj2] = cap2; }
                    if ((dj2 < uLen ? Uarr[dj2] : 0) + units > cap2 + 1e-9) { failDay = dj2; break; }
                  }
                }
              }
              if (failDay >= 0) break;
            }
            if (failDay < 0) break;
            k = dir === 1 ? (failDay - rEs + 1) : (rEs + len - failDay);
          }
        }
      } else {
        while (k <= maxK) {
          var ok = true;
          for (var wj = 0; wj < work.length && ok; wj++) {
            var aw2 = work[wj], wri2 = aw2.ri, Uarr2 = usage[wri2], uLen2 = Uarr2.length, units2 = aw2.units;
            var cCap2 = aw2.constCap, capFn2 = aw2.capOn;
            for (var sj = 0; sj < rel.length && ok; sj++) {
              var b0 = rEs + dir * k + rel[sj][0], b1 = rEs + dir * k + rel[sj][1];
              var dgEnd = Math.ceil(b1);
              var cArr2 = cCap2 >= 0 ? null : ensureFloatBuf(capCaches, wri2, dgEnd, -1);
              for (var dg = Math.floor(b0); dg < dgEnd; dg++) {
                var frac = Math.min(b1, dg + 1) - Math.max(b0, dg);
                if (frac <= 0) continue;
                var cap3 = cCap2 >= 0 ? cCap2 : (dg >= 0 ? cArr2[dg] : capFn2(dg));
                if (cap3 < 0) { cap3 = capFn2(dg); cArr2[dg] = cap3; }
                if ((dg >= 0 && dg < uLen2 ? Uarr2[dg] : 0) + units2 * frac > cap3 + 1e-9) { ok = false; break; }
              }
            }
          }
          if (ok) break;
          k++;
        }
      }
    }
    if (k > maxK) k = 0;
    if (k) {
      t.levelDelay = (+t.levelDelay || 0) + k;
      movedSet[t.uid] = true;
    }

    for (j = 0; j < work.length; j++) {
      var aw3 = work[j], wri3 = aw3.ri, units3 = aw3.units;
      for (var sk = 0; sk < rel.length; sk++) {
        var u0 = rEs + dir * k + rel[sk][0], u1 = rEs + dir * k + rel[sk][1];
        var duStart = Math.floor(u0), duEnd = Math.ceil(u1);
        if (duStart >= duEnd) continue;
        var Uarr3 = ensureFloatBuf(usage, wri3, duEnd, 0);
        for (var du = duStart; du < duEnd; du++) {
          var fracU = Math.min(u1, du + 1) - Math.max(u0, du);
          if (fracU > 0 && du >= 0) Uarr3[du] += units3 * fracU;
        }
      }
    }

    placed[ri] = 1;
    placedCount++;

    if (k) {
      if (useFast) {
        if (alap) {
          ctx.alapDirty = true;
        } else {
          var resP = propagateForward(ctx, ri, propHeap, inProp);
          if (resP.sp2Changed) {
            switchToExactList();
          } else if (resP.projEFChanged) {
            flushClamped();
          }
        }
      } else {
        runFullCpm(ctx, false);
      }
    }

    // Unlock successors after propagating any ES changes from ri so their keys are up to date.
    var svR = succs[ri];
    for (j = 0; j < svR.length; j++) {
      var toR = svR[j].to;
      if (--remPreds[toR] === 0 && !placed[toR]) {
        if (useFast) enqueueReadyFast(toR);
        else readyList.push(toR);
      }
    }
  }
}

export default OP;
