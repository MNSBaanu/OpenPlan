---
title: Microsoft Project XML: keep the baseline
labels: help wanted, enhancement
---

## What happens

A plan loses its baseline when it goes through Microsoft Project XML. The export doesn't write it, and the import skips it with "the baseline was not imported". Without a baseline there are no variances and no earned value.

This one is a little bigger than our "good first issue" tasks.

## Where

- `src/lib/io/exportMsp.ts` writes the tasks, and `src/lib/io/importMsp.ts` reads them.
- `OP.setBaseline` in `src/core/core.js` shows what a baseline contains: for each task its start, finish, duration in days, cost and work in hours, and the time it was saved.

## What a fix could look like

- **Export:** when the plan has a baseline, write a `<Baseline>` with `<Number>0</Number>` in every task that is in it. The order of the elements matters to Microsoft Project, so look it up in Microsoft's documentation of the format ("Project XML Data Interchange Schema").
- **Import:** read the baseline with number 0 from the tasks that have one, and remove the warning. The other baselines (1 to 10) can still be skipped, with a warning.
- The file has no time for when the baseline was saved, so use the time of the import.
- Update the Microsoft Project part of `docs/export.md`.

## How to check it

- Unit test: a plan with a baseline has the same baseline dates, durations, work and costs after export and import.
- Unit test: a plan without a baseline has none afterwards.
- `src/lib/io/importMsp.test.ts` has a task with a baseline that you can use. Its test for the warning needs a change.
- If you have Microsoft Project or ProjectLibre, please open an exported file there and say so in your pull request. If not, that's fine too.
