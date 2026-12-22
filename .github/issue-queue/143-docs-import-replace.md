---
title: Import guide: explain what happens to the plan that is open
labels: good first issue, documentation
---

## What to do

`docs/import-tasks.md` explains how to import tasks from Excel or CSV, but not what happens to the plan you have open. The import **replaces** it. Readers should know this before they start, and know how to get their old plan back.

Add a short part, in plain English with short sentences:

- The import makes a new plan. It does not add tasks to the open one.
- The plan that was open can be brought back with **File › Open › Restore Previous Project**. This works for one plan only: the last one that was replaced.
- To be safe, save a project file (**File › Save**) or a version (**File › Versions**) first.
- To add a plan to the open one instead: import the tasks, save them as a project file, restore the old plan, and use **File › Open › Insert as Subproject…**.

Put the first two points near the top, and link to `docs/export.md` for the part about project files.

## Where

- `docs/import-tasks.md`
- `loadProject` in `src/lib/actions.ts` and `replaceProject` in `src/store.ts` show what happens to the old plan.

## How to check it

Try every step with the sample plan and a small table, and change the text where the app behaves differently.
