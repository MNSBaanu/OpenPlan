# Save, export, print and share a plan

OpenPlan gives you several ways to keep a backup, send a copy to someone else, or use your plan in another tool.

## Quick guide

| I want to… | Choose |
|---|---|
| Keep a full backup I can open again in OpenPlan | **File › Save** (`.openplan`) |
| Open the task table in Excel or Google Sheets | **File › Export › Excel workbook (`.xlsx`)** or **CSV (`.csv`)** |
| Move the plan into Microsoft Project or ProjectLibre | **File › Export › Microsoft Project XML (`.xml`)** |
| Put milestones and deadlines on a calendar app | **File › Export › Calendar file (`.ics`)** |
| Drop a chart into a slide deck or Word report | **File › Export › Picture (`.png`)** or **Vector picture (`.svg`)** |
| Print on paper or make a PDF | **File › Print** (or **Ctrl+P**) |
| Send someone a quick copy without uploading anything | **File › Save › Share a copy as a link** |
| Work on the same plan together in real time | Start a live session (see [How live sessions work](live-sessions.md)) |

---

## Project file (`.openplan`)

Use **File › Save** (or **Save As…**) to save a `.openplan` file on your computer.

- **Best for:** backups and reopening the exact same plan later in OpenPlan.
- **Included:** everything — tasks, links, resources, assignments, rates, baselines, notes, custom fields, calendars, holidays and comments.
- **Not included:** browser-only UI settings (such as dark mode) and saved version snapshots from **File › Versions**.

`.openplan` is the **only** format that keeps every OpenPlan feature intact.

---

## Excel (`.xlsx`) and CSV (`.csv`)

Use **File › Export › Excel workbook (`.xlsx`)** or **CSV (`.csv`)** to export the task table.

- **Best for:** spreadsheets, quick calculations, sharing a flat task list, or re-importing tasks later.
- **Included:** ID, WBS, task name, outline level, duration, start and finish dates, predecessors, assigned resources, work, cost, ES/EF/LS/LF, total slack, critical flag, percent complete, **Notes**, and any **custom fields** defined in Project information.
  - `.xlsx` stores real dates and numbers.
  - `.csv` exports the same table as plain text with a UTF-8 BOM.
- **Not included:** baseline snapshots, resource rate tables and vacations, holiday calendars, comments, task colours, or chart layouts.

---

## Microsoft Project XML (`.xml`)

Use **File › Export › Microsoft Project XML (`.xml`)** to export the schedule in MSP XML format.

- **Best for:** opening the plan in Microsoft Project, ProjectLibre, or another compatible scheduler.
- **Included:** project metadata, tasks, hierarchy, durations, dates, dependencies, notes, deadlines, resources, assignments and the baseline.
- **Not included:** custom fields, comments, OpenPlan-specific view preferences, version snapshots, and some visual styling details.
- OpenPlan keeps one baseline. When you import a Microsoft Project file, its first baseline is kept and any others are not imported. The file does not say when the baseline was saved, so OpenPlan uses the import time.

---

## Calendar file (`.ics`)

Use **File › Export › Calendar file (`.ics`)** to create an iCalendar file for Google Calendar, Outlook, or Apple Calendar.

- **Best for:** showing key dates in a regular calendar.
- **Included:** milestones and task deadlines as all-day events.
- **Not included:** regular non-milestone tasks without deadlines, durations/bars, dependencies, resources, costs, or notes on every row.

---

## Picture (`.png` and `.svg`)

Use **File › Export › Picture (`.png`)** for Word reports and slides, or **Vector picture (`.svg`)** for sharp scaling at any size.

- **Which views can be exported:** **Gantt Chart**, **Network Diagram**, **WBS Chart** and **Team Chart**.
- **Why the button is sometimes grey:** the open view is not one of those four chart views (for example Task Board, Resource Sheet, Resource Usage, Cost & budget, or Reports). Switch to one of the four chart views first.
- **Not included:** interactive editing, hidden/collapsed subtasks, or raw data tables outside the drawn SVG.

---

## Print and PDF

Use **File › Print** (or **Ctrl+P**). To make a PDF, choose **Save as PDF** in the browser's print dialog.

- You can choose paper size (**A4**, **A3**, **Letter**), orientation (landscape or portrait), and **fit on one page**.
- A tall **Gantt Chart** splits across pages with its header repeated on each page.
- **Not included:** interactive controls or underlying editable project data (print produces a static snapshot of the current view).

---

## Share a copy as a link

Use **File › Save › Share a copy as a link** to create a URL that carries the plan directly in the link fragment (`#plan=...`).

- Nothing is uploaded to a server.
- Anyone who opens the link is asked before replacing their current plan, and they get **their own separate copy**. Changes they make do **not** update your plan.
- **Not included:** live syncing with your copy (for real-time collaboration, see [How live sessions work](live-sessions.md)). Very large plans may produce links that are too long for some messaging apps — use a `.openplan` file instead.
