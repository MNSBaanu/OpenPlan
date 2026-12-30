import { useEffect, useState } from 'react';
import { S } from '../store';
import { openDropped } from '../lib/actions';

const hasFiles = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files');

// Opens a project file that is dropped anywhere on the planner, and shows a border while one is over the window.
export default function FileDrop() {
  const [over, setOver] = useState(false);
  useEffect(() => {
    // Files are handled before the page sees them, so the Task Board only reacts to its own cards.
    const onOver = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault(); e.stopPropagation();
      // An open dialog belongs to the plan behind it, so that plan must not change now.
      const free = !S().dialog;
      e.dataTransfer!.dropEffect = free ? 'copy' : 'none';
      setOver(free);
    };
    // Without a related element, the file has left the window or the drag was cancelled.
    const onLeave = (e: DragEvent) => { if (!e.relatedTarget) setOver(false); };
    const onDrop = (e: DragEvent) => {
      setOver(false);
      if (!hasFiles(e)) return;
      e.preventDefault(); e.stopPropagation();
      if (!S().dialog) openDropped(e.dataTransfer!.files);
    };
    window.addEventListener('dragover', onOver, true);
    window.addEventListener('dragleave', onLeave, true);
    window.addEventListener('drop', onDrop, true);
    return () => {
      window.removeEventListener('dragover', onOver, true);
      window.removeEventListener('dragleave', onLeave, true);
      window.removeEventListener('drop', onDrop, true);
    };
  }, []);
  return over ? <div className="file-drop" aria-hidden="true"><span>Drop the file to open it</span></div> : null;
}
