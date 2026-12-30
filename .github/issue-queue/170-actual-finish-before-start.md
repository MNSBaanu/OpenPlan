---
title: Task details: the actual finish can be before the actual start
labels: good first issue, bug
---

## What happens

In the task details you can enter an **Actual start** of 20 December and an **Actual finish** of 1 December. Both are saved without a message, so the task finished before it started.

## Where

- `src/components/Drawer.tsx`: the fields **Actual start** and **Actual finish**
- `src/views/GanttView.tsx`: the same two dates can be shown as columns in the Gantt table. Look for `actualFinish`.

## What a fix could look like

Don't save the date, and show a message such as "The actual finish can't be before the actual start." The field then shows the old date again. The duration field in the same file does this already: it calls `st.toast` and returns `false`.

Please use one small function for both places. An empty date is always allowed, and so is the same day for both.

## How to check it

- Try both fields in the task details, in both orders: a finish that is too early, and a start that is too late.
- Do the same with the columns **Actual start** and **Actual finish** in the Gantt table.
- Add unit tests for the function, and run `npm run e2e -- editing`.
