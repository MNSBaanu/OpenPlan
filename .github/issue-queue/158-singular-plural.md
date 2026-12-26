---
title: Wording: "1 tasks" and "1 days" should be "1 task" and "1 day"
labels: good first issue, bug
---

## What happens

Some texts always use the plural, also for one:

- **Mark on Track** with one task to update says "Updated 1 tasks to 1 Mar 26". Pressing it again says "Removed on-track progress from 1 tasks".
- **File** › **Info** shows "1 days" for a plan of one day. So does **Cost & Budget**, and the Dashboard report says "1 working days".

## Where

- `updateAsScheduled` and `levelAll` in `src/lib/taskOps.ts`. One text in `levelAll` is right already, the one with "Still overallocated" is not.
- `createRecurring` in the same file writes "1 times" in the notes.
- The message after opening a Microsoft Project file, in `readProjectFile` in `src/lib/actions.ts`
- The duration in `src/components/Chrome.tsx`, `src/views/BudgetView.tsx` and `src/views/ReportsView.tsx`

## What a fix could look like

A small helper with a unit test, for example `count(1, 'task')` for "1 task" and `count(3, 'task')` for "3 tasks", used in these places. Durations can be 0.5 or 2.5: "0.5 days" and "2.5 days" are fine.

## How to check it

- Delete all tasks but one in the sample project, give it a duration of 1 day, and look at the texts above.
- With more than one, nothing changes.
- `npm test` passes.
