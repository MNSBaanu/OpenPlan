---
title: Import: say which columns were not used
labels: good first issue, enhancement
---

## What happens

When you import tasks from Excel or CSV, OpenPlan reads the columns it knows and leaves out the others, such as Start, Finish or Priority. The dialog does not say so. People who import a table with dates may expect to get those dates, and only find out later that they were not used.

## Where

- `projectFromTable` in `src/lib/io/importTable.ts` matches the headings with the list `COLUMNS`.
- `ImportDialog` in `src/components/Dialogs.tsx` shows the result ("Found 3 tasks and 2 resources…").

## What a fix could look like

- Return the headings that were not matched, for example as `ignored: string[]`. Leave out empty headings. When the table has no headings, the list is empty.
- Show them in the dialog in the same quiet style as the "Found…" line, for example "Not used: Start, Priority. OpenPlan calculates the dates from the durations and the links."
- Show the second sentence only when a Start or Finish column was left out. This is information, not a warning.

## How to check it

- Paste a table with the headings `Task Name, Duration, Start, Priority`: the dialog names Start and Priority.
- Paste a table with only known headings, and one without headings: there is no message.
- Add a unit test. The existing import tests are in `src/lib/features.test.ts`.
