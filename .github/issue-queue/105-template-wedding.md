---
title: Add a "Wedding" starter template
labels: good first issue, enhancement
---

## What to do

Add a **Wedding** starter template, for people planning a wedding or a similar private event.

Templates are in `src/lib/templates.ts`. Each one is a list of lines: `[outline level, task name, duration in days (0 = milestone), predecessors by row ID]`. The **Home renovation** template is a good example to copy.

A good template has:

- 20 to 35 tasks in 4 to 6 summary groups, for example Budget and guest list, Venue and date, Suppliers (catering, photographer, music, flowers), Invitations, Final weeks, The day.
- Realistic durations and links, so the critical path makes sense.
- A milestone for the day itself.

## How to check it

`npm test` runs the template test in `src/lib/features.test.ts`, which checks that every template schedules without loops or broken links. Open the template from **File > New** and check that the Gantt chart looks sensible.
