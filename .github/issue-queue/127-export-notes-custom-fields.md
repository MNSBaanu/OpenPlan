---
title: Include notes and custom fields in the Excel and CSV export
labels: good first issue, enhancement
---

## What happens

**File › Export** to Excel or CSV leaves out the **Notes** of each task and any **custom fields** the user added in Project information. The CSV import already reads a Notes column, so notes are lost when a plan is exported and imported again.

## Where

`taskTable` in `src/core/io.js` builds the rows for both files. Notes are in `r.task.notes`. The custom fields are listed in `p.customFields`, and each value is in `r.task.custom[field.id]`.

## What a fix could look like

Add the new columns at the end, so the existing ones stay where they are: first **Notes**, then one column for each custom field, with the field's name as the heading. A task without a value gets an empty cell, and number fields stay numbers.

## How to check it

- Add a unit test: a plan with a note and two custom fields has the right headings and values in `OP.io.taskTable(p)`.
- Add a unit test: a note with a comma and a line break is the same after `projectFromTable(OP.io.toCSV(p))`. The test "re-imports an OpenPlan CSV export" in `src/lib/features.test.ts` is a good example.
- Export a plan to Excel and open it.
