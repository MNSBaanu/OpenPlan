---
title: Add unit tests for the task-type rules in taskOps.ts
labels: good first issue, help wanted
---

## What happens

`src/lib/taskOps.ts` has the rules that keep duration, work and units in step for Fixed Units, Fixed Work and Fixed Duration tasks, and for effort-driven tasks. They have no unit tests, so a change there could break scheduling without anyone noticing.

## Where

These functions take a project and a task, and do not need the store, so they are easy to test:

- `taskWork(p, t)`
- `setDuration(p, t, d)`
- `setWork(p, t, hours)`
- `changeAssignments(p, t, fn)`
- `setUnits(p, t, k, units)`

## What to do

Add `src/lib/taskOps.test.ts` with tests such as:

- A Fixed Work task: changing the duration scales the units of work resources, and the work stays the same.
- A Fixed Duration task: changing the work changes the units, not the duration.
- `setWork` on a task with no one assigned returns the message and changes nothing.
- An effort-driven task: adding a second person halves the duration.
- Material resources are never scaled.

The helpers in `src/core/schedule.test.ts` show how to build a small plan with resources.

## How to check it

`npm test` passes, and the new tests fail if you break one of the rules on purpose.
