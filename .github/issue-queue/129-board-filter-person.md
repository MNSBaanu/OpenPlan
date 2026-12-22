---
title: Task Board: show only one person's tasks
labels: help wanted, enhancement
---

## What happens

The **Task Board** always shows every task. In a team meeting you often want to see the cards of one person, and on a big plan they are hard to find.

This one is a little bigger than our "good first issue" tasks.

## Where

- `src/views/BoardView.tsx`. `tasks` is the list of cards.
- A task's people are in `r.task.assignments`. Each `res` there is the `uid` of a resource in `st.p.resources`.
- `src/views/Sheets.tsx` has an example of a `toolbar` above a view.

## What a fix could look like

- Add a **Show** list above the columns: **Everyone**, one entry for each person (resources of the kind Work), and **Not assigned**.
- The numbers in the column headings count only the cards shown.
- When nobody is on the team yet, don't show the list.
- When the chosen person is removed from the plan, go back to Everyone.
- The choice doesn't have to be remembered after a reload.

## How to check it

Open the sample plan and choose one person: only their cards are left, and moving a card still works. Check it on a narrow screen and in dark mode. Please put the filter itself in a small function with unit tests, for one person, for Not assigned and for a task with two people.
