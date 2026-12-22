---
title: Add unit tests for "Mark on Track"
labels: good first issue
---

## What happens

**Task › Mark on Track** sets the progress of every task to what the plan says should be done by the status date. Pressing it again takes that progress away. The code is `updateAsScheduled` in `src/lib/taskOps.ts`, and it has no unit tests.

## What to do

Add tests to `src/lib/taskOps.test.ts`. The `openPlan` helper in that file opens a small plan, and its second argument lets you change the plan first, for example to set `p.start` and `p.statusDate`. Use fixed dates, so the test gives the same result every day.

- A task that should be finished gets 100% and both actual dates.
- A task that should be half done gets 50% and only an actual start.
- A task that starts after the status date stays at 0%.
- A task that is already further than planned keeps its progress.
- Pressing it a second time puts back the progress from before.
- When a task was changed by hand in between, the second press does not take the progress away.
- When there is nothing to update, a message appears (`S().toastMsg`).

## How to check it

`npm test` passes. To see that a test works, change the rule it covers for a moment and check that it fails.
