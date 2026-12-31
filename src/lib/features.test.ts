import { describe, expect, it } from 'vitest';
import OP from '../core';
import { TEMPLATES, fromTemplate } from './templates';
import { notUsedNote, parseTable, projectFromTable } from './io/importTable';
import { decodePlan, encodePlan } from './share';
import { toXlsx } from './io/xlsx';

describe('templates', () => {
  it('has unique template ids', () => {
    expect(new Set(TEMPLATES.map(template => template.id)).size).toBe(TEMPLATES.length);
  });

  it.each(TEMPLATES.map(template => [template.name, template] as const))('%s has useful durations, milestones and a valid outline', (_, template) => {
    const project = fromTemplate(template);
    expect(project.tasks.some(task => task.milestone)).toBe(true);
    expect(project.tasks[0].level).toBe(1);
    project.tasks.forEach((task, index) => {
      if (index > 0) expect(task.level).toBeLessThanOrEqual(project.tasks[index - 1].level + 1);
      if (!task.milestone && !OP.model.isSummary(project, index)) {
        expect(task.duration).toBeGreaterThanOrEqual(0.5);
        expect(task.duration).toBeLessThanOrEqual(60);
      }
    });
  });

  it.each(TEMPLATES.map(t => [t.name, t] as const))('%s schedules without loops or bad links', (_, t) => {
    const p = fromTemplate(t), s = OP.schedule(p);
    expect(p.tasks).toHaveLength(t.tasks.length);
    expect(s.cycle).toEqual([]);
    const linked = t.tasks.filter(l => l[3]).length;
    expect(p.tasks.filter((x: any) => x.preds.length).length).toBe(linked);
  });
});

describe('table import', () => {
  it('splits CSV with quotes, and tab-separated text pasted from Excel', () => {
    expect(parseTable('a,"b, c","say ""hi"""\r\n1,2,3\n')).toEqual([['a', 'b, c', 'say "hi"'], ['1', '2', '3']]);
    expect(parseTable('Task\tDays\nDesign\t5')).toEqual([['Task', 'Days'], ['Design', '5']]);
  });

  it('reads semicolon-separated files, as saved by spreadsheets in many European languages', () => {
    expect(parseTable('Task Name;Duration;Predecessors\nDesign;5;\nBuild;3;1')).toEqual([
      ['Task Name', 'Duration', 'Predecessors'], ['Design', '5', ''], ['Build', '3', '1']
    ]);
    const res = projectFromTable('Task Name;Duration;Predecessors\nDesign;5;\nBuild;3;1');
    expect(res.project.tasks.map((t: any) => [t.name, t.duration])).toEqual([['Design', 5], ['Build', 3]]);
  });

  it('keeps a comma inside a quoted cell of a semicolon-separated file', () => {
    expect(parseTable('Task Name;Duration\n"Design, build";5')).toEqual([['Task Name', 'Duration'], ['Design, build', '5']]);
  });

  it('ignores separators inside quotes when choosing the separator from the heading line', () => {
    expect(parseTable('"Task; name",Duration\nDesign,5')).toEqual([['Task; name', 'Duration'], ['Design', '5']]);
    expect(parseTable('"Task; name; or title",Duration\nDesign,5')).toEqual([['Task; name; or title', 'Duration'], ['Design', '5']]);
    expect(parseTable('"Name, in full";Duration\nDesign;5')).toEqual([['Name, in full', 'Duration'], ['Design', '5']]);
    expect(parseTable('"Task\tname",Duration\nDesign,5')).toEqual([['Task\tname', 'Duration'], ['Design', '5']]);
    expect(parseTable('"Say ""a; b; c""",Days\nDesign,5')).toEqual([['Say "a; b; c"', 'Days'], ['Design', '5']]);
  });

  it('reads Windows line endings, with or without a newline at the end', () => {
    const rows = [['Task', 'Days'], ['Design', '5'], ['Build', '3']];
    expect(parseTable('Task;Days\r\nDesign;5\r\nBuild;3\r\n')).toEqual(rows);
    expect(parseTable('Task;Days\r\nDesign;5\r\nBuild;3')).toEqual(rows);
    expect(parseTable('Task,Days\r\nDesign,5\r\nBuild,3')).toEqual(rows);
  });

  it('skips empty lines in the middle', () => {
    expect(parseTable('Task;Days\n\nDesign;5\r\n\r\n;\nBuild;3\n\n')).toEqual([['Task', 'Days'], ['Design', '5'], ['Build', '3']]);
  });

  it('detects the separator after leading blank lines', () => {
    const res = projectFromTable('\r\n  \r\nTask;Days;Predecessors\r\nDesign;5;\r\nBuild;3;1');
    const [design, build] = res.project.tasks;
    expect(res.tasks).toBe(2);
    expect(design.name).toBe('Design');
    expect(design.duration).toBe(5);
    expect(build.preds).toEqual([{ uid: design.uid, type: 'FS', lag: 0 }]);
    expect(parseTable('\n\t\n\tTask\tDays\n1\tDesign\t5')).toEqual([['', 'Task', 'Days'], ['1', 'Design', '5']]);
  });

  it('matches columns by heading and maps predecessors from the ID column', () => {
    const res = projectFromTable([
      'ID,WBS,Task Name,Duration,Predecessors,Resources,% Complete',
      'T1,1,Build,,,,',
      'T2,1.1,Design,1w,,Ana [50%],',
      'T3,1.2,Code,3d,T2FS+1d,"Ana, Ben",40',
      'T4,2,Launch,0,T3,,'
    ].join('\n'));
    const [build, design, code, launch] = res.project.tasks;
    expect(res.tasks).toBe(4);
    expect(res.resources).toBe(2);
    expect(build.level).toBe(1);
    expect(design.level).toBe(2);
    expect(design.duration).toBe(5);
    expect(design.assignments).toEqual([{ res: res.project.resources[0].uid, units: 50 }]);
    expect(code.preds).toEqual([{ uid: design.uid, type: 'FS', lag: 1 }]);
    expect(code.percent).toBe(40);
    expect(launch.milestone).toBe(true);
    expect(launch.preds[0].uid).toBe(code.uid);
    expect(res.warnings).toEqual([]);
  });

  it('re-imports an OpenPlan CSV export with the same outline and links', () => {
    const p = OP.demo(), res = projectFromTable(OP.io.toCSV(p));
    expect(res.project.tasks.map((t: any) => [t.name, t.level])).toEqual(p.tasks.map((t: any) => [t.name, t.level]));
    expect(res.project.tasks.map((t: any) => t.preds.length)).toEqual(p.tasks.map((t: any) => t.preds.length));
  });

  it('includes notes and custom fields in taskTable and preserves multiline notes in CSV round-trip', () => {
    const p = OP.model.blank();
    p.customFields = [
      { id: 'cf_team', name: 'Team', type: 'text' },
      { id: 'cf_points', name: 'Points', type: 'number' }
    ];
    const t1 = OP.model.newTask(p, {
      name: 'Alpha',
      level: 1,
      duration: 2,
      notes: 'Line 1, with comma\nLine 2',
      custom: { cf_team: 'Core', cf_points: 5 }
    });
    const t2 = OP.model.newTask(p, { name: 'Beta', level: 1, duration: 1 });
    p.tasks.push(t1, t2);

    const table = OP.io.taskTable(p);
    expect(table[0].slice(-3)).toEqual(['Notes', 'Team', 'Points']);
    expect(table[1].slice(-3)).toEqual(['Line 1, with comma\nLine 2', 'Core', 5]);
    expect(table[2].slice(-3)).toEqual(['', '', '']);

    const reimported = projectFromTable(OP.io.toCSV(p));
    expect(reimported.project.tasks[0].notes).toBe('Line 1, with comma\nLine 2');
    expect(reimported.project.tasks[1].notes).toBe('');
  });

  it('matches people regardless of name case and assigns a person once per task', () => {
    const res = projectFromTable([
      'Task Name,Duration,Resources',
      'Design,5,Sam',
      'Build,3,sam',
      'Test,2,"Ann, Ann"'
    ].join('\n'));
    expect(res.resources).toBe(2);
    expect(res.project.resources.map((r: any) => r.name)).toEqual(['Sam', 'Ann']);
    const [design, build, test] = res.project.tasks;
    expect(design.assignments).toHaveLength(1);
    expect(build.assignments).toHaveLength(1);
    expect(build.assignments[0].res).toBe(design.assignments[0].res);
    expect(test.assignments).toEqual([{ res: res.project.resources[1].uid, units: 100 }]);
  });

  it('reads name, duration and predecessors when there are no headings, and reports problems', () => {
    const res = projectFromTable('Design,5\nBuild,soon,1\nTest,2,1, 9');
    expect(res.project.tasks.map((t: any) => t.name)).toEqual(['Design', 'Build', 'Test']);
    expect(res.project.tasks[1].duration).toBe(1);
    expect(res.warnings).toEqual(['1 duration was not understood and set to 1 day']);
    expect(() => projectFromTable('\n\n')).toThrow('There are no rows to import.');
  });
});

describe('unused import columns', () => {
  it('names the headings that were not read and explains that dates are calculated', () => {
    const res = projectFromTable([
      'Task Name,Duration,Start,Priority',
      'Design,5,2026-01-05,High',
      'Build,3,2026-01-12,Low'
    ].join('\n'));
    expect(res.ignored).toEqual(['Start', 'Priority']);
    expect(res.warnings).toEqual([]);
    expect(notUsedNote(res.ignored)).toBe('Not used: Start, Priority. OpenPlan calculates the dates from the durations and the links.');
  });

  it('adds the dates sentence only when a Start or Finish heading was left out', () => {
    expect(notUsedNote(['Priority'])).toBe('Not used: Priority.');
    const ignoredFor = (heading: string) => projectFromTable(`Task Name,Duration,${heading}\nDesign,5,x`).ignored;
    for (const heading of ['Start Date', 'Finish Date', 'Actual Start', 'START', 'finish']) {
      expect(ignoredFor(heading)).toEqual([heading]);
      expect(notUsedNote(ignoredFor(heading))).toBe(`Not used: ${heading}. OpenPlan calculates the dates from the durations and the links.`);
    }
    for (const heading of ['Restart', 'Restart Date', 'Started', 'Prefinish']) {
      expect(ignoredFor(heading)).toEqual([heading]);
      expect(notUsedNote(ignoredFor(heading))).toBe(`Not used: ${heading}.`);
    }
  });

  it('has nothing to report for known headings, a table without headings, or empty headings', () => {
    expect(projectFromTable('ID,WBS,Task,Level,Duration (days),Predecessors,Resources,% Complete,Notes\n1,1,Design,1,5,,,, ').ignored).toEqual([]);
    expect(projectFromTable('Design,5\nBuild,3,1').ignored).toEqual([]);
    expect(projectFromTable('Task Name,Duration,\nDesign,5').ignored).toEqual([]);
    expect(projectFromTable('Task Name,Duration,   ,Priority\nDesign,5,,High').ignored).toEqual(['Priority']);
    expect(notUsedNote([])).toBe('');
  });

  it('trims heading whitespace and names a repeated heading only once, keeping the order', () => {
    const res = projectFromTable('Task Name,Duration," Start ", Priority ,Start\nDesign,5,,High,');
    expect(res.ignored).toEqual(['Start', 'Priority']);
    expect(notUsedNote(res.ignored)).toBe('Not used: Start, Priority. OpenPlan calculates the dates from the durations and the links.');
  });

  it('lists the custom field columns of an exported CSV as not used', () => {
    const p = OP.model.blank();
    p.customFields = [
      { id: 'cf_team', name: 'Team', type: 'text' },
      { id: 'cf_points', name: 'Points', type: 'number' }
    ];
    p.tasks.push(OP.model.newTask(p, { name: 'Alpha', level: 1, duration: 2, custom: { cf_team: 'Core', cf_points: 5 } }));
    const res = projectFromTable(OP.io.toCSV(p));
    expect(res.ignored).toContain('Start');
    expect(res.ignored).toContain('Finish');
    expect(res.ignored.slice(-2)).toEqual(['Team', 'Points']);
  });
});

describe('share links', () => {
  it('round-trips a plan through the link text', async () => {
    const p = OP.demo(), data = await encodePlan(p);
    expect(data).toMatch(/^[\w-]+$/);
    expect(await decodePlan(data)).toEqual(OP.io.fromJSON(JSON.stringify(p)));
  });

  it('rejects damaged links', async () => {
    await expect(decodePlan('not-a-plan')).rejects.toThrow();
  });
});

describe('Excel export', () => {
  it('keeps impossible dates as text and writes a valid leap day as a date', () => {
    const bytes = toXlsx([['Task', 'Notes', 'Start'], ['2026-02-29', '2026-13-01', '2028-02-29']], 'Tasks');
    const text = new TextDecoder().decode(bytes);
    expect(text).toContain('>2026-02-29</t>');
    expect(text).toContain('>2026-13-01</t>');
    expect(text).not.toContain('<v>NaN</v>');
    expect(text).toContain('<v>46812</v>');
  });

  it('writes a zip with the workbook parts and real dates', () => {
    const bytes = toXlsx([['Task', 'Start', 'Days'], ['Design <1>', '2026-01-05', 3]], 'Tasks');
    const text = new TextDecoder().decode(bytes);
    expect([...bytes.slice(0, 4)]).toEqual([0x50, 0x4b, 0x03, 0x04]);
    expect(new DataView(bytes.buffer).getUint16(bytes.length - 12, true)).toBe(6);
    expect(text).toContain('xl/worksheets/sheet1.xml');
    expect(text).toContain('<v>46027</v>');
    expect(text).toContain('Design &lt;1&gt;');
  });
});

describe('table import ids', () => {
  it('keeps links when task IDs contain dashes or letters', () => {
    for (const ids of [['T-1', 'T-2', 'T-3'], ['A1', 'A2', 'A3'], ['1', '2', '3']]) {
      const res = projectFromTable(`ID,Task,Duration,Predecessors\n${ids[0]},Design,3,\n${ids[1]},Build,4,${ids[0]}\n${ids[2]},Test,2,"${ids[1]}FS+1d, ${ids[0]}SS"\n`);
      expect(res.warnings).toEqual([]);
      expect(res.project.tasks.map((t: any) => t.preds.length)).toEqual([0, 1, 2]);
      expect(res.project.tasks[2].preds).toEqual([
        { uid: res.project.tasks[1].uid, type: 'FS', lag: 1 },
        { uid: res.project.tasks[0].uid, type: 'SS', lag: 0 }
      ]);
    }
  });
});
