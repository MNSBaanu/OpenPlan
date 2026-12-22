---
title: Add a "Moving house" starter template
labels: good first issue, enhancement
---

## What to do

**File › New** offers starter templates such as Wedding and Home renovation. Add one for **moving house**: something many people plan, with a fixed date and many small jobs.

## Where

Add an entry to `TEMPLATES` in `src/lib/templates.ts`. Each line is `[outline level, task name, duration in days, predecessors by row number]`. The Wedding template is a good example.

## What it should have

- 3 to 5 phases, for example Plan and budget, Book and notify, Pack, Moving day, Settle in.
- 12 to 25 tasks in total, with realistic durations between 0.5 and 60 days.
- At least one milestone (duration `0`), such as "Keys collected" or "Moving day".
- Links between the tasks, so the dates follow each other. Give each phase line a duration of `1` and no predecessors, as the other templates do.
- Your own wording. Please do not copy a checklist from another site.

## How to check it

`npm test` checks every template by itself: a milestone, sensible durations, a valid outline and no broken links. Then open the template from **File › New** and check that the Gantt chart makes sense.
