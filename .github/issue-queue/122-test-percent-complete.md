---
title: Add unit tests for setting % complete
labels: good first issue
---

## What happens

Setting **% complete** also fills in or clears the actual start and finish dates. These rules are in `setPercent` and `markPercent` in `src/lib/taskOps.ts` and have no unit tests.

## What to do

Add tests to `src/lib/taskOps.test.ts`. The `openPlan` helper in that file opens a small plan from a list of names and levels.

For `setPercent`:

- 50% on a task that has not started fills in the actual start with its planned start, and leaves the actual finish empty.
- 100% fills in both dates.
- Going from 100% back to 50% clears the actual finish and keeps the actual start.
- 0% clears both dates.
- An actual start that is already there is not replaced.

For `markPercent`:

- It changes every selected task in one step, so one undo brings them all back.
- It skips summary tasks. With only a summary selected, nothing changes and a message appears (`S().toastMsg`).

## How to check it

`npm test` passes. To see that a test works, change the rule it covers for a moment and check that it fails.
