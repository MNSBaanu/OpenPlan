# Keep your work safe

OpenPlan saves your plan in your browser, not on a server. That means you do not need an account, and your plan stays private on your device. It also means it helps to know what deletes it and how to keep a safe copy.

## 1. Automatic saving in this browser

Every change you make is saved automatically in this browser on this computer. Look at the status bar at the bottom of the screen: **Saved in this browser** means autosave is working.

Because the plan lives inside your browser's storage:

- Clearing your browser data (or site storage) deletes your plan and your saved versions.
- Private or incognito windows delete saved data when you close them.
- Opening OpenPlan in a different browser, or on another computer, will not show this plan.
- If you open OpenPlan in two tabs of the same browser, saving in one tab updates the other tab automatically and restarts **Undo** from there.

On most browsers (except Firefox), OpenPlan asks the browser once after your first edit to keep its stored data. That is only a request, not a guarantee.

If the status bar shows **Project too large for autosave — use File › Save** or **Browser storage unavailable — use File › Save**, save a project file right away.

## 2. Save a project file and move to another computer

To keep a separate backup copy — or to open your plan on another computer or browser — save a `.openplan` file:

1. Open **File › Save** and click **Save** (or press **Ctrl+S** / **⌘+S**).
   - Use **Save As…** to save a copy under a new name or location.
   - In browsers that support direct file saving, **Ctrl+S** / **⌘+S** saves back to the same file until you reload or open another plan. In other browsers, each save downloads a new `.openplan` file.
2. Copy the `.openplan` file to your other computer (for example by email, USB drive, or cloud storage).
3. On the other computer, open OpenPlan and choose **File › Open › Browse…**, or drop the `.openplan` file onto the window.

A `.openplan` file keeps your whole plan, but not browser-only settings (such as dark mode) or saved versions. For other export options such as Excel, CSV, Microsoft Project XML, calendar files, and images, see [Save, export and print](export.md).

## 3. Save and restore named versions

Use **File › Versions** to save named snapshots before a big change:

1. Open **File › Versions**.
2. Type a name (for example, `Before sprint 2`) and click **Save version**. If you leave the name blank, OpenPlan picks the next free number such as `Version 1`, `Version 2`, and so on.
3. To go back to an older version, click **Restore** beside it and confirm. Your current plan is kept under **File › Open › Restore Previous Project**.
4. To remove a version you no longer need, click the delete icon beside it and confirm. Deleting a version cannot be undone.

Up to **30** versions are kept, newest first. When you already have 30 versions and save another one, OpenPlan asks you to confirm that the oldest version will be removed.

Versions are stored in **this browser only**. They are not included when you save a `.openplan` file, and clearing browser data deletes them too.

## 4. Undo vs. Restore Previous Project

Both help you go back, but they cover different situations:

| Tool | What it does | How far back it goes | Survives a page reload? |
| --- | --- | --- | --- |
| **Undo** (**Ctrl+Z** / **⌘+Z**) | Undoes your recent edits in the current plan | Up to 100 steps (about 20 MB) | No |
| **File › Open › Restore Previous Project** | Brings back the plan that was open before the last New, Open, Sample, template, or version restore | Only the last replaced plan | Yes |

Use **Undo** right after a mistake while editing. Use **File › Open › Restore Previous Project** only to recover the last plan that was replaced (including after a page reload) — it does **not** restore ordinary **Undo** history lost when you reload the page.

## 5. The save-file reminder

After you make at least **25 edits** over **10 minutes** or more without saving a file or opening another plan, OpenPlan shows a small reminder titled **Keep a copy of this plan**:

- Click **Save a file** to save a `.openplan` copy. This resets the edit counter.
- Click **Not now** to hide the reminder for **3 days**, even if you reload the page or keep editing.

The reminder waits while the getting started guide, the **File** screen, a dialog, or a live session is open. Opening another plan or starting a new or sample project also resets the edit counter.

## 6. How saving works in a live session

When you edit together in a live session, your changes are saved in your browser **and** sent end-to-end encrypted through the relay server so everyone in the session sees them:

- **Undo** and **Redo** only affect your own changes.
- If you go offline, your changes stay in your browser and are sent when you reconnect. If this browser runs out of room to keep them, the session's plan opens instead and your version is kept under **File › Open › Restore Previous Project**.
- Closing the tab does **not** leave the session; reopening OpenPlan in the same browser rejoins it.
- When you join a live session, your earlier plan is kept under **File › Open › Restore Previous Project** after you leave the session. Only the last replaced plan is kept.
- The save-file reminder does not appear during a live session, because other people have the plan too. Still, it is good practice to save a `.openplan` file before finishing — inactive sessions are deleted from the relay after 30 days.

For full details on starting, joining, and leaving live sessions, see [How live sessions work](live-sessions.md).
