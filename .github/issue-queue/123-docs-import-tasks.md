---
title: Write a short guide: how to import tasks from Excel or CSV (docs/import-tasks.md)
labels: good first issue, documentation
---

## What to do

**File › Open › Import from Excel or CSV** turns a task list from a spreadsheet into a plan. It understands more than the dialog has room to explain. Write `docs/import-tasks.md`, in plain English with short sentences, covering:

- How to do it: copy the cells and paste them, or choose a CSV file.
- The headings it knows, with the other names it accepts for each one (for example Task Name, Task or Activity).
- What happens when there are no headings.
- How to show the outline: a Level column, a WBS column, or spaces before the name.
- How to write durations (`5`, `2w`, `16h`, and `0` for a milestone), predecessors (`3`, `5SS+2d`) and people (`Ana [50%], Ben`).
- What is not read, such as start and finish dates. OpenPlan works out the dates from the durations and links.
- What the messages after an import mean.

Include a small example table that people can copy and try.

The rules are in `src/lib/io/importTable.ts`, and `parseDuration` is in `src/core/core.js`. `docs/scheduling.md` is a good example of the style.

Link the new guide from the **More** list in the README.

## How to check it

Paste your example into the import dialog. The plan it creates matches what the guide says.
