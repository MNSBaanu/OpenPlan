---
title: Add unit tests for indenting and moving tasks
labels: good first issue
---

## What happens

`indent` and `move` in `src/lib/taskOps.ts` change the outline of a plan. A mistake there could put tasks under the wrong summary, but they have no unit tests.

## What to do

Add tests to `src/lib/taskOps.test.ts`. The `openPlan` helper in that file opens a small plan from a list of names and levels. Select tasks with `S().select([...])`, call the function, then check the names and levels.

For `indent`:

- Indenting a task makes it a subtask of the one above.
- The first task cannot be indented, and a task cannot go more than one level below the one above.
- Indenting or outdenting a summary takes its subtasks along.
- Outdenting a task at level 1 changes nothing.

For `move`:

- A summary moves past the next one together with its subtasks.
- The first task cannot move up, and the last one cannot move down.
- A subtask does not leave its summary.
- With two separate tasks selected, nothing moves and a message appears (`S().toastMsg`).

## How to check it

`npm test` passes. To see that a test works, change the code it covers for a moment and check that it fails.
