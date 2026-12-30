import { useEffect, useRef, useState, type InputHTMLAttributes } from 'react';
import OP from '../core';
import { S } from '../store';

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> & {
  value: string;
  // Return false to reject the edit (the field reverts).
  onCommit: (v: string) => boolean | void;
  // Move to the previous/next row (grid cells).
  onNav?: (dir: 1 | -1) => void;
  fk?: string;
};

// Text field that edits locally and commits on Enter or blur, like a spreadsheet cell.
export default function Field({ value, onCommit, onNav, fk, ...rest }: Props) {
  const [v, setText] = useState(value);
  const typed = useRef(value);       // what the box holds right now
  const shown = useRef(value);       // the last value that came from outside
  const focused = useRef(false);
  const cancelled = useRef(false);
  const last = useRef<string | null>(null);
  const setV = (x: string) => { typed.current = x; setText(x); };
  // An outside change (another person in a live session, undo) is shown unless you are in the middle of typing in this cell.
  useEffect(() => {
    last.current = null;
    if (!focused.current || typed.current === shown.current) { typed.current = value; setText(value); }
    shown.current = value;
  }, [value]);

  const commit = () => {
    if (cancelled.current) { cancelled.current = false; return; }
    if (v === value || v === last.current) return;
    last.current = v;
    if (onCommit(v) === false) { last.current = null; setV(value); }
  };

  return (
    <input
      {...rest}
      data-fk={fk}
      value={v}
      onFocus={e => { focused.current = true; rest.onFocus?.(e); }}
      onBlur={() => { focused.current = false; commit(); }}
      onChange={e => setV(e.target.value)}
      onKeyDown={e => {
        if (e.key === 'Enter' || ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && onNav)) {
          e.preventDefault();
          commit();
          if (onNav) onNav(e.key === 'ArrowUp' ? -1 : 1);
          else (e.target as HTMLInputElement).blur();
        } else if (e.key === 'Escape') {
          setV(value);
          cancelled.current = true;
          (e.target as HTMLInputElement).blur();
        }
      }}
    />
  );
}

type DateProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'> & {
  value: string;
  onCommit: (v: string) => void | boolean;
  fk?: string;
};

// True for a date OpenPlan can use. Otherwise says why (an empty or half-typed date gets no message).
export function dateOk(v: string): boolean {
  if (OP.util.parseDate(v) != null) return true;
  if (v) S().toast('Enter a year from ' + OP.util.MIN_YEAR + ' to ' + OP.util.MAX_YEAR + '.', true);
  return false;
}

// Date input that commits only complete dates in the years OpenPlan can use, so typing a year digit by digit
// does not save dates like 0002-01-05. Other input reverts on blur.
export function DateField({ value, onCommit, fk, ...rest }: DateProps) {
  const [v, setV] = useState(value);
  const focused = useRef(false);
  useEffect(() => { if (!focused.current) setV(value); }, [value]);
  const ok = (x: string) => x === '' || (/^\d{4}-\d{2}-\d{2}$/.test(x) && OP.util.parseDate(x) != null);
  return (
    <input
      {...rest}
      type="date"
      data-fk={fk}
      value={v}
      onFocus={e => { focused.current = true; rest.onFocus?.(e); }}
      onChange={e => {
        const x = e.target.value;
        setV(x);
        if (ok(x) && x !== value && onCommit(x) === false) setV(value);
      }}
      onBlur={() => { focused.current = false; if (!ok(v)) { if (v !== value) dateOk(v); setV(value); } }}
    />
  );
}
