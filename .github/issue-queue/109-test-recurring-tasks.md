---
title: Add unit tests for recurring tasks
labels: help wanted
---

## What happens

`createRecurring` in `src/lib/taskOps.ts` creates a summary task with one subtask per occurrence, every N days, weeks or months. It has a special rule for months (an occurrence on the 31st falls on the last day of shorter months), but no unit tests.

## What to do

The date calculation is inside `createRecurring`, which also reads and writes the store. A good approach:

1. Move the date calculation into a small exported function, for example `recurringDates(cal, first, count, every, unit)`, that returns the day numbers. Keep `createRecurring` behaving exactly as before.
2. Add tests in `src/lib/taskOps.test.ts` for:
   - every 2 weeks, 4 times
   - every working day, skipping weekends and holidays
   - every month from 31 January: 31 Jan, 28 Feb (29 in a leap year), 31 Mar, 30 Apr
   - every 3 months across a year end

## How to check it

`npm test` passes, and creating a recurring task in the app (Task tab, **Recurring Task**) still works as before.
