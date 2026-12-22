---
title: Reports: a button to copy the table for Word or Excel
labels: help wanted, enhancement
---

## What happens

Many people use OpenPlan to write a project report. They can print a report or save it as a PDF, but there is no quick way to put one table, such as **Milestones**, into their own document.

This one is a little bigger than our "good first issue" tasks.

## Where

- `ReportsView` in `src/views/ReportsView.tsx`: the buttons are in the `rpt-tools` toolbar, and the open report is the element with the id `report`.
- `ShareDialog` in `src/components/Dialogs.tsx` shows how the app copies text and what it does when copying is not allowed.

## What a fix could look like

- Add a **Copy table** button. It copies the tables of the open report as text, with a tab between cells and a new line for each row. Word and Excel both understand that.
- Include the headings and the total row. A report with several tables gets an empty line between them.
- Show a short message, "Table copied". If the browser refuses, say so.
- Don't show the button when the report has no table.

## How to check it

Put the code that turns a table into text in its own function, with unit tests: headings and totals are included, and a line break or tab inside a cell becomes a space. Then copy **Milestones** and **Project overview** and paste them into a spreadsheet.
