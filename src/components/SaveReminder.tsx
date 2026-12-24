import { useStore } from '../store';
import { runAction } from '../lib/actions';
import { remindLater, useReminderDue } from '../lib/backup';

// Offers to save a file after some work that is only in this browser. It waits while something else is open.
export default function SaveReminder() {
  const due = useReminderDue();
  const busy = useStore(s => s.guide || s.backstage || !!s.dialog || s.collab.status !== 'off');   // in a live session others have the plan too
  return (
    <div role="status">
      {due && !busy && <div className="save-reminder">
        <b>Keep a copy of this plan</b>
        <p>It is saved only in this browser. If the browser data is deleted, the plan is gone. A file on your computer is safe.</p>
        <div><button className="btn primary" onClick={() => runAction('save')}>Save a file</button><button className="btn" onClick={remindLater}>Not now</button></div>
      </div>}
    </div>
  );
}
