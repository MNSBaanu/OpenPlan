import { useEffect, useState } from 'react';
import OP from '../core';
import { S, ask } from '../store';
import Icon from '../components/Icon';
import { TEMPLATES, fromTemplate, type Template } from '../lib/templates';

const REPO = 'https://github.com/MNSBaanu/OpenPlan';
// The page title from index.html; the app replaces it with the project name.
const PAGE_TITLE = document.title;

export const enterApp = () => { location.hash = 'app'; };
const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });

function openSample() {
  ask('Open the sample project? Your current plan can be restored with Undo.', () => {
    S().replaceProject(OP.demo(), 'Sample project loaded');
    enterApp();
  }, 'Open sample');
}

function openTemplate(t: Template) {
  ask('Start a new plan from the “' + t.name + '” template? Your current plan can be restored with Undo.', () => {
    S().replaceProject(fromTemplate(t), t.name + ' template loaded');
    enterApp();
  }, 'Use template');
}

const TRUST: [string, string][] = [
  ['check', 'Free and open source'],
  ['shield', 'No sign-up'],
  ['bolt', 'Works offline'],
  ['save', 'Plans stay on your device']
];

// [icon, group, items]
const FEATURES: [string, string, string[]][] = [
  ['gantt', 'Schedule', [
    'Gantt chart with phases, subtasks and milestones',
    'Four link types with lead and lag',
    'Critical path and slack, worked out for you',
    'Constraints, deadlines and drag-to-move bars'
  ]],
  ['users', 'People and money', [
    'People, materials and fixed costs',
    'Working calendars, holidays and time off',
    'Workload heatmap and resource leveling',
    'Budget by phase, by person and by month'
  ]],
  ['target', 'Track progress', [
    'Baselines to compare against the original plan',
    '% complete and actual dates',
    'Earned value: SPI, CPI and estimate at completion',
    'Task board with Not started, In progress and Done'
  ]],
  ['share', 'Share and export', [
    '11 printable reports, or save them as PDF',
    'Charts as PNG or SVG for your documents',
    'Excel, CSV and Microsoft Project XML',
    'Milestones as a calendar file (.ics)'
  ]]
];

const STEPS: [string, string][] = [
  ['List the work', 'Type your tasks and how long they take, then indent them into phases. That outline is your WBS.'],
  ['Link the tasks', 'Say which task waits for which. OpenPlan schedules everything and finds the critical path.'],
  ['Add people and costs', 'Assign people, rates and materials. Anyone overloaded is flagged, and costs add up as you go.'],
  ['Share the plan', 'Print reports, export the charts, or invite others to edit the plan with you live.']
];

// [feature, OpenPlan, paid desktop software]; true = yes, false = no, string = text
const COMPARE: [string, boolean | string, boolean | string][] = [
  ['Price', 'Free and open source', 'Paid licence or subscription'],
  ['Account or sign-up', 'None', 'Licence needed'],
  ['Gantt chart, critical path and WBS', true, true],
  ['Resources, baselines and earned value', true, true],
  ['Printable reports and chart exports', true, true],
  ['Editing one plan together', 'Live, end-to-end encrypted', true],
  ['Enterprise portfolio management', false, true]
];

const PRIVACY: [string, string][] = [
  ['Saved in your browser', 'Every change is saved on this device as you work, so you can close the tab and carry on later.'],
  ['Saved as a file', 'Keep a .openplan file on your computer. Installed from Chrome or Edge, a double-click opens it.'],
  ['Never uploaded', 'Plans are only sent during a live session, and then encrypted first. Visits are counted anonymously, without cookies.']
];

const FAQ: [string, string][] = [
  ['Is OpenPlan really free?', 'Yes. There are no accounts, trials or paid tiers, and the source code is open under the MIT License.'],
  ['Can several people edit one plan?', 'Yes. Start a live session and send the invite link. Everyone sees the same plan update as it is edited, who else is there, and the comments left on tasks. The plan is encrypted in your browser with a key that only travels in the link, so the relay that passes the changes on cannot read it.'],
  ['How is it different from Microsoft Project?', 'OpenPlan covers the planning most projects need: scheduling, the critical path, resources, baselines, earned value, budgets and reports. It runs in your browser for free, and several people can edit one plan together live. It does not open .mpp files directly and has no enterprise features. It is not affiliated with Microsoft.'],
  ['Where is my project stored?', 'In this browser, saved automatically as you work, and in .openplan files you save to your computer. Your plan is not uploaded anywhere unless you start a live session, and then it is encrypted in your browser before it leaves.'],
  ['Can I move a task list in from a spreadsheet?', 'Yes. Paste rows from Excel, or choose a CSV file with File › Open, and OpenPlan turns them into tasks.'],
  ['Can I bring in a plan from Microsoft Project?', 'Yes, as XML. In Microsoft Project choose File › Save As and pick XML (ProjectLibre, which is free, can do the same and can also open .mpp files). Then use File › Open › Import from Microsoft Project XML in OpenPlan. Tasks, links with lag, constraints, resources, assignments and holidays come across, and anything that cannot is listed after the import. You can also export a plan as Microsoft Project XML, so plans move both ways. OpenPlan does not open .mpp files directly.'],
  ['Can I put the charts in a report?', 'Yes. Every chart exports as PNG or SVG, and each of the 11 reports prints or saves as a PDF.'],
  ['Does it work on a phone?', 'Yes. On a phone you can switch between the task table and the chart, and pinch to zoom the timeline. Large plans are still easiest to edit on a laptop or desktop.']
];

// Screenshots of the real app, taken from the sample project (see public/assets/shots).
const SHOTS = ['gantt', 'network', 'wbs', 'budget', 'reports'] as const;
type ShotKey = (typeof SHOTS)[number];

const TABS: [ShotKey, string, string, string, string][] = [
  ['gantt', 'Gantt chart', 'gantt', 'Gantt chart with milestones, links and the critical path in red.',
    'The OpenPlan Gantt chart: a task table on the left, a timeline strip above, and bars, links, milestones and the critical path in red on the right.'],
  ['network', 'Network diagram', 'network', 'Network diagram of one sprint, with ES, EF, LS, LF and slack on every task.',
    'The OpenPlan network diagram: each task is a box showing its early and late start and finish, its duration and its slack, joined by arrows.'],
  ['wbs', 'WBS', 'tree', 'Work breakdown structure, generated from your task outline.',
    'The OpenPlan work breakdown structure: the project at the top, four phases below it, and the tasks under each phase.'],
  ['budget', 'Budget', 'wallet', 'Cost and budget: planned spend against your approved budget.',
    'The OpenPlan budget view: budget, planned cost and remaining amount, with a monthly cost chart and a cumulative cost chart.'],
  ['reports', 'Reports', 'report', 'Printable reports, such as this project overview. There are eleven.',
    'An OpenPlan report: the project overview with start, finish, cost and task figures, and a table of work packages.']
];

function Preview() {
  const [tab, setTab] = useState<ShotKey>('gantt');
  const cur = TABS.find(t => t[0] === tab)!;
  // Fetch the other screenshots shortly after the page loads, so switching tabs is instant.
  useEffect(() => {
    const t = setTimeout(() => SHOTS.forEach(k => { new Image().src = './assets/shots/' + k + '.webp'; }), 1200);
    return () => clearTimeout(t);
  }, []);
  return (
    <div className="lp-preview">
      <div className="lp-tabs" role="tablist" aria-label="Preview">
        {TABS.map(([k, label, icon]) => (
          <button key={k} role="tab" aria-selected={tab === k} aria-label={label} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>
            <Icon name={icon} /><span>{label.split(' ')[0]}{label.includes(' ') && <span className="lp-more"> {label.split(' ').slice(1).join(' ')}</span>}</span>
          </button>
        ))}
      </div>
      <div className="lp-shot" role="tabpanel">
        <img src={'./assets/shots/' + tab + '.webp'} width={2400} height={1520} alt={cur[4]} decoding="async" />
      </div>
      <p className="lp-caption">{cur[3]} From the Library Booking sample project.</p>
    </div>
  );
}

// A small drawing of a live session: two people working in the same Gantt chart.
// [task, start column, length in columns, who is editing it]
const LIVE_ROWS: [string, number, number, string?][] = [
  ['Agree the scope', 1, 3],
  ['Design the screens', 4, 4, 'Priya'],
  ['Build the app', 6, 6],
  ['Test with users', 12, 3, 'Tom'],
  ['Launch', 15, 0]
];
const LIVE_COLORS: Record<string, string> = { Priya: '#2f7d6d', Tom: '#3d5fa8' };

function LiveDrawing() {
  return (
    <div className="lp-live-art" aria-hidden="true">
      <div className="lp-live-bar">
        <span className="lp-live-title">Booking app launch</span>
        <span className="lp-live-people">
          {Object.entries(LIVE_COLORS).map(([n, c]) => <i key={n} style={{ background: c }}>{n[0]}</i>)}
          <b>3 people here</b>
        </span>
      </div>
      <ul>
        {LIVE_ROWS.map(([name, start, len, who]) => (
          <li key={name}>
            <span className="lp-live-name">{name}</span>
            <span className="lp-live-track">
              <span className={'lp-live-task' + (len ? '' : ' ms') + (who ? ' busy' : '')}
                style={{ gridColumn: len ? start + ' / span ' + len : start + ' / span 1', ...(who ? { '--who': LIVE_COLORS[who] } as React.CSSProperties : {}) }}>
                {who && <em>{who}</em>}
              </span>
            </span>
          </li>
        ))}
      </ul>
      <p className="lp-live-note" style={{ '--who': LIVE_COLORS.Tom } as React.CSSProperties}>
        <b>Tom</b> Can testing start on Monday instead?
      </p>
    </div>
  );
}

function Head({ title, text }: { title: string; text?: string }) {
  return (
    <div className="lp-head">
      <h2>{title}</h2>
      {text && <p>{text}</p>}
    </div>
  );
}

function Cell({ v }: { v: boolean | string }) {
  if (typeof v === 'string') return <>{v}</>;
  return v
    ? <span className="lp-yes"><Icon name="check" /><span className="sr">Yes</span></span>
    : <span className="lp-no"><Icon name="minus" /><span className="sr">No</span></span>;
}

export default function Landing() {
  useEffect(() => { document.title = PAGE_TITLE; }, []);
  const toTop = (e: React.MouseEvent) => { e.preventDefault(); document.querySelector('.landing')?.scrollTo({ top: 0, behavior: 'smooth' }); };
  return (
    <div className="landing">
      <header className="lp-nav">
        <a className="lp-brand" href="#" onClick={toTop}>
          <img className="logo" src="./assets/OpenPlan.png" alt="" width={26} height={26} />OpenPlan
        </a>
        <nav className="lp-links" aria-label="Sections">
          <button onClick={() => scrollTo('features')}>Features</button>
          <button onClick={() => scrollTo('live')}>Plan together</button>
          <button onClick={() => scrollTo('templates')}>Templates</button>
          <button onClick={() => scrollTo('faq')}>FAQ</button>
        </nav>
        <button className="lp-btn" onClick={enterApp}>Open the app</button>
      </header>

      <main>
        <section className="lp-hero">
          <div className="lp-hero-text">
            <h1>Turn a task list into a complete project plan.</h1>
            <div className="lp-hero-side">
              <p className="lp-lede">
                Type your tasks, how long they take and what depends on what. OpenPlan schedules the work, finds the
                critical path, and draws the Gantt chart, network diagram, WBS and budget for you.
              </p>
              <div className="lp-actions">
                <button className="lp-btn lg" onClick={enterApp}>Start planning <Icon name="chevR" /></button>
                <button className="lp-btn lg ghost" onClick={openSample}>Try the sample project</button>
              </div>
            </div>
          </div>
          <ul className="lp-trust" aria-label="Highlights">
            {TRUST.map(([icon, label]) => <li key={label}><Icon name={icon} />{label}</li>)}
          </ul>
          <div className="lp-stage">
            <Preview />
          </div>
        </section>

        <section className="lp-block" id="features">
          <Head title="One plan, every chart and report" text="Everything is drawn from the same plan and updates as you edit it, so the charts never drift out of date." />
          <div className="lp-groups">
            {FEATURES.map(([icon, title, items]) => (
              <div key={title} className="lp-group">
                <h3><Icon name={icon} />{title}</h3>
                <ul>{items.map(i => <li key={i}>{i}</li>)}</ul>
              </div>
            ))}
          </div>
        </section>

        <section className="lp-live" id="live">
          <div className="lp-live-text">
            <h2>Plan together, live</h2>
            <p>
              Send an invite link and edit the same plan at the same time. You see who is there, what they are working
              on, and the comments they leave on tasks.
            </p>
            <p>
              The plan is encrypted in your browser with a key that only travels in the link, so the relay that passes
              changes on cannot read it. No accounts, for anyone.
            </p>
            <button className="lp-btn lg light" onClick={enterApp}>Start a plan <Icon name="chevR" /></button>
          </div>
          <LiveDrawing />
        </section>

        <section className="lp-block" id="how">
          <Head title="From a list of tasks to a finished plan" text="You don’t need any experience with project management software." />
          <ol className="lp-steps">
            {STEPS.map(([title, text]) => (
              <li key={title}>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="lp-block" id="templates">
          <Head title="Start from a template" text="Coursework, software, events, research or a home renovation: pick the closest one and change it to fit." />
          <ul className="lp-templates">
            {TEMPLATES.map(t => (
              <li key={t.id}>
                <div>
                  <h3>{t.name}</h3>
                  <p>{t.desc}. {t.tasks.length} tasks.</p>
                </div>
                <button className="lp-btn ghost" onClick={() => openTemplate(t)} aria-label={'Open the ' + t.name + ' template'}>Open</button>
              </li>
            ))}
          </ul>
        </section>

        <section className="lp-block" id="compare">
          <Head title="Free, and honest about what it does" text="OpenPlan covers the core planning techniques without a licence. It is not a replacement for enterprise tools." />
          <div>
            <div className="lp-table-wrap">
              <table className="lp-table">
                <thead>
                  <tr><th scope="col"><span className="sr">Feature</span></th><th scope="col" className="us">OpenPlan</th><th scope="col">Paid desktop software<small>such as Microsoft Project</small></th></tr>
                </thead>
                <tbody>
                  {COMPARE.map(([k, a, b]) => (
                    <tr key={k}><th scope="row">{k}</th><td className="us"><Cell v={a} /></td><td><Cell v={b} /></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="lp-fine">OpenPlan is an independent project. It is not affiliated with or endorsed by Microsoft or ProjectLibre. Microsoft, Microsoft Project and Excel are trademarks of the Microsoft group of companies, and other names are the property of their owners. They are used here only to say which file formats OpenPlan can read and write.</p>
          </div>
        </section>

        <section className="lp-block" id="privacy">
          <Head title="Your work stays with you" />
          <dl className="lp-privacy">
            {PRIVACY.map(([title, text]) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}
          </dl>
        </section>

        <section className="lp-block" id="faq">
          <Head title="Questions" />
          <div className="lp-faq">
            {FAQ.map(([q, a]) => <details key={q}><summary>{q}<Icon name="chevD" /></summary><p>{a}</p></details>)}
          </div>
        </section>

        <section className="lp-end">
          <div>
            <h2>Ready to plan your project?</h2>
            <p>Open the app to continue your plan, or explore the sample project first.</p>
          </div>
          <div className="lp-actions">
            <button className="lp-btn lg" onClick={enterApp}>Start planning <Icon name="chevR" /></button>
            <button className="lp-btn lg ghost" onClick={openSample}>Try the sample project</button>
          </div>
        </section>
      </main>

      <footer className="lp-footer">
        <div className="lp-foot-brand">
          <a className="lp-brand" href="#" onClick={toTop}>
            <img className="logo" src="./assets/OpenPlan.png" alt="" width={22} height={22} />OpenPlan
          </a>
          <p>Free, browser-based project planning.</p>
        </div>
        <nav aria-label="Footer">
          <a href={REPO} target="_blank" rel="noreferrer">Source on GitHub</a>
          <a href={REPO + '/issues'} target="_blank" rel="noreferrer">Report an issue</a>
          <a href={REPO + '/blob/main/LICENSE'} target="_blank" rel="noreferrer">MIT License</a>
        </nav>
        <p className="lp-foot-credit">Made by <a href="https://github.com/MNSBaanu" target="_blank" rel="noreferrer">MNS Baanu</a></p>
        <a className="lp-foot-badge" href="https://builtlist.space/products/openplan?utm_source=badge&utm_medium=embed&utm_campaign=listed" target="_blank" rel="noopener">
          <img src="https://builtlist.space/badges/listed-dark.png" width={250} height={68} alt="Listed on BuiltList" />
        </a>
      </footer>
    </div>
  );
}
