import { useEffect } from 'react';
import { useStore, S, VIEW_NAMES, focusKey } from './store';
import { runAction } from './lib/actions';
import * as ops from './lib/taskOps';
import { TitleBar, StatusBar, Backstage } from './components/Chrome';
import Ribbon from './components/Ribbon';
import Drawer from './components/Drawer';
import { openFind } from './components/FindBar';
import FileDrop from './components/FileDrop';
import Guide from './components/Guide';
import SaveReminder from './components/SaveReminder';
import GanttView from './views/GanttView';
import BoardView from './views/BoardView';
import { NetworkView, WbsView, OrgView } from './views/Diagrams';
import { ResourcesView, WorkloadView } from './views/Sheets';
import BudgetView from './views/BudgetView';
import ReportsView from './views/ReportsView';

const VIEWS = {
  gantt: GanttView, board: BoardView, network: NetworkView, wbs: WbsView, resources: ResourcesView,
  org: OrgView, workload: WorkloadView, budget: BudgetView, reports: ReportsView
};

function onKeyDown(e: KeyboardEvent) {
  const st = S(), tag = (e.target as HTMLElement).tagName.toLowerCase();
  const editing = tag === 'input' || tag === 'textarea' || tag === 'select';
  const mod = e.ctrlKey || e.metaKey, key = e.key.toLowerCase();
  if (st.dialog) return;
  if (mod && key === 's') { e.preventDefault(); runAction('save'); return; }
  if (mod && key === 'p') { e.preventDefault(); runAction('print'); return; }
  if (mod && !editing && key === 'z') { e.preventDefault(); if (e.shiftKey) st.redoAct(); else st.undoAct(); return; }
  if (mod && !editing && key === 'y') { e.preventDefault(); st.redoAct(); return; }
  if (e.key === 'Escape' && st.menu) { st.setUI({ menu: null }); return; }
  if (st.view !== 'gantt') return;
  if (mod && !e.shiftKey && !e.altKey && key === 'f' && !st.backstage) { e.preventDefault(); openFind(); return; }
  const inp = e.target as HTMLInputElement, cellAllSelected = tag === 'input' && !!inp.dataset.fk && inp.selectionStart === 0 && inp.selectionEnd === inp.value.length;
  if (mod && (!editing || cellAllSelected) && key === 'a') { e.preventDefault(); const all = st.s.rows.map((r: any) => r.task.uid); st.select(all, all[0]); return; }
  // Same keys as Microsoft Project. F2 does nothing in a text box, so this also works while the cursor is in a cell.
  if (mod && e.key === 'F2') { e.preventDefault(); if (e.shiftKey) ops.unlinkSelected(); else ops.linkSelected(); return; }
  if (e.altKey && e.shiftKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    e.preventDefault();
    const fk = (document.activeElement as HTMLElement | null)?.dataset?.fk;
    ops.indent(e.key === 'ArrowRight' ? 1 : -1);
    if (fk) focusKey(fk, false);
    return;
  }
  //Move the selected task up or down.
  if (e.altKey && e.shiftKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
    e.preventDefault();
    const fk = (document.activeElement as HTMLElement | null)?.dataset?.fk;
    ops.move(e.key === 'ArrowDown' ? 1 : -1);
    if (fk) focusKey(fk, false);
    return;
  }
  // Insert does nothing in a text box, so it can add a task even while the cursor is in a task cell.
  if (editing && !(e.key === 'Insert' && (e.target as HTMLElement).classList.contains('cell'))) return;
  // A Mac keyboard's "delete" key sends Backspace and it has no Delete or Insert key (#85). Outside a text
  // field Backspace deletes the selected tasks too; in a field it still only deletes a letter.
  if (e.key === 'Delete' || (e.key === 'Backspace' && !mod && !(e.target as HTMLElement).isContentEditable)) { e.preventDefault(); ops.deleteSelected(); }
  else if (e.key === 'Insert') { e.preventDefault(); ops.addTask(false); }
}

export default function App() {
  const view = useStore(s => s.view);
  const bars = useStore(s => s.bars);

  useEffect(() => { document.documentElement.setAttribute('data-bars', bars); }, [bars]);
  useEffect(() => {
    // Close an open ribbon menu when clicking anywhere outside it.
    const onDown = (e: MouseEvent) => {
      if (S().menu && !(e.target as Element).closest('.menu-wrap')) S().setUI({ menu: null });
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onDown);
    return () => { window.removeEventListener('keydown', onKeyDown); window.removeEventListener('mousedown', onDown); };
  }, []);

  const View = VIEWS[view] || GanttView;
  return <>
    <TitleBar />
    <Ribbon />
    <div className="layout">
      <div className="viewbar" aria-hidden="true"><span>{VIEW_NAMES[view]}</span></div>
      <main><View /></main>
      <Drawer />
    </div>
    <StatusBar />
    <Guide />
    <SaveReminder />
    <Backstage />
    <FileDrop />
  </>;
}
