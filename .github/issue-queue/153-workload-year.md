---
title: Resource Usage: show the year when a plan is longer than one year
labels: good first issue, enhancement
---

## What happens

The columns in Resource Usage are weeks, such as "5 Jan" and "12 Jan". The year is left out. In a plan that continues into the next year, you cannot see in the table where the new year starts. Only the text that appears when you point at a cell shows the year.

## Where

`WorkloadView` in `src/views/Sheets.tsx`: `U.fmt(w.dn).replace(/ \d+$/, '')` removes the year.

## What a fix could look like

Show the year in the first column, and in the first column of each new year, for example "4 Jan 27". Leave it out in the others, so the columns stay narrow. When the whole plan is in one year, nothing needs to change.

## How to check it

- In the sample project, set the duration of task 10 to 300 days and open **Resource** › **Resource Usage**.
- A plan within one year looks as it did before.
- Add a screenshot to your pull request.
