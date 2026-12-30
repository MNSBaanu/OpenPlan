---
title: Task Board: say when the chosen person has no tasks
labels: good first issue, enhancement
---

## What happens

On the Task Board you can choose one person under **Show**. If that person has no tasks, you see three empty columns with a 0 and nothing else. It looks as if the tasks are gone.

## Where

`src/views/BoardView.tsx`. The list `tasks` holds the tasks after the filter, and `allTasks` holds all of them.

## What a fix could look like

When the filter leaves no tasks, show a short text in place of the columns, such as "No tasks for A. Perera", with a line below it: "Choose Everyone to see all tasks." The filter stays visible, so it can be changed. For **Not assigned** it could say "Every task has a person".

The class `empty` is used for such texts in other views, for example in `src/views/GanttView.tsx`.

## How to check it

- Open the sample project, add a person in **Resource Sheet**, and choose this person on the Task Board.
- Give every task a person and choose **Not assigned**.
- With tasks in the filter, nothing changes.
- Try it at the width of a phone (390 px) too, and add a screenshot to your pull request.
- `npm run e2e -- views` passes.
