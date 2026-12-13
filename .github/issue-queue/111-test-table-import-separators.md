---
title: Add unit tests for CSV separator detection in table import
labels: good first issue, help wanted
---

## What happens

`parseTable` in `src/lib/io/importTable.ts` guesses the separator from the first line: a tab if there is one, otherwise `;` or `,`, whichever appears more often. Spreadsheets in many European languages save CSV files with `;`. The existing tests in `src/lib/features.test.ts` cover commas, quotes and tabs, but not `;` or the tricky cases.

## What to do

Add tests for:

- A `;`-separated file with headings, for example `Task Name;Duration;Predecessors`.
- A `;`-separated file where a task name contains a comma, for example `"Design, build";5`.
- A comma-separated file where the heading line contains a `;` inside quotes.
- Windows line endings (`\r\n`) and a missing newline at the end.
- Empty lines in the middle, which are skipped.

If a test shows a wrong result, fix `parseTable` in the same pull request and say what was wrong.

## How to check it

`npm test` passes.
