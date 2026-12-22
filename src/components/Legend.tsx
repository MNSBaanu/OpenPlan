import type { JSX } from 'react';
import type { Store } from '../store';
import { legendItems, type LegendMark } from '../lib/legend';

const bar = (fill: string, edge: string) => <rect x="2.5" y="2.5" width="35" height="13" rx="2" fill={`var(--${fill})`} stroke={`var(--${edge})`} />;
const flag = (color: string) => <><path d="M16 2h8l-4 6z" fill={`var(--${color})`} /><path d="M20 7v9" stroke={`var(--${color})`} strokeWidth="1.5" /></>;
const line = (color: string, dash?: string) => <path d="M20 1v16" stroke={`var(--${color})`} strokeWidth="1.5" strokeDasharray={dash} />;

// The same shapes and colour variables as the chart (STYLE in core/charts.js), so they match in every theme.
const MARKS: Record<LegendMark, JSX.Element> = {
  task: bar('bar', 'bar-edge'),
  critical: bar('critical', 'critical-edge'),
  late: bar('warn', 'bar-edge'),
  progress: <>{bar('bar', 'bar-edge')}<rect x="3" y="7.5" width="20" height="3" rx="1" fill="var(--bar-progress)" /></>,
  summary: <path d="M2 5h36v8l-5-4H7l-5 4z" fill="var(--summary)" />,
  milestone: <path d="M20 3l6 6-6 6-6-6z" fill="var(--milestone)" />,
  split: <><rect x="2.5" y="2.5" width="11" height="13" rx="2" fill="var(--bar)" stroke="var(--bar-edge)" /><rect x="26.5" y="2.5" width="11" height="13" rx="2" fill="var(--bar)" stroke="var(--bar-edge)" /><path d="M14 9h12" stroke="var(--bar)" strokeWidth="1.5" strokeDasharray="2 3" /></>,
  link: <><path d="M4 4h12v9h13" fill="none" stroke="var(--link)" strokeWidth="1.25" /><path d="M28 9l8 4-8 4z" fill="var(--link)" /></>,
  baseline: <rect x="2" y="7" width="36" height="4" fill="var(--baseline)" />,
  deadline: flag('good'),
  missed: flag('critical'),
  today: line('accent', '4 3'),
  status: line('warn'),
  weekend: <rect x="8" y="1" width="24" height="16" fill="var(--weekend)" stroke="var(--border)" />
};

export default function Legend({ st }: { st: Store }) {
  return (
    <ul className="legend" aria-label="What the chart shows">
      {legendItems(st).map(({ id, label, text }) => (
        <li key={id}><svg width="40" height="18" viewBox="0 0 40 18" aria-hidden="true">{MARKS[id]}</svg><span><b>{label}</b> {text}</span></li>
      ))}
    </ul>
  );
}
