---
title: Show missed deadlines and late tasks on the Task Board
labels: good first issue, enhancement
---

## What happens

The Gantt view warns you when a task finishes after its deadline or is behind schedule. The **Task Board** shows neither, so a team that works from the board can miss it.

## Where

- The cards are drawn in `src/views/BoardView.tsx`.
- Each row already has `r.missedDeadline` and `r.late`.
- The **Milestones** report in `src/views/ReportsView.tsx` shows the same two things with `<span className="chip bad">` and `<span className="chip warn">`.

## What a fix could look like

Add a small chip to the card: **Deadline missed** when `r.missedDeadline` is true, or **Late** when only `r.late` is true. A task only counts as late when the plan has a status date or a baseline.

## How to check it

Open the sample plan and give a task a deadline before its finish date (in the details panel). Its card on the Task Board shows **Deadline missed**. Check it in light and dark mode, and on a narrow screen.
