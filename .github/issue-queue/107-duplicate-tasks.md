---
title: Duplicate the selected tasks
labels: help wanted, enhancement
---

## What happens

There is no way to copy a task, or a summary with its subtasks. Repeating a block of work (for example the same steps for each floor of a building) means typing every task again.

## What a fix could look like

- A **Duplicate** button in the Task tab of the ribbon (`src/components/Ribbon.tsx`) and a function in `src/lib/taskOps.ts`.
- It copies the selected tasks with their subtasks, and inserts the copies right after the last selected block.
- Copies get new IDs (`M.newTask`). Links between tasks inside the copied block are copied too, pointing to the new copies; links to tasks outside the block are kept as they are.
- Progress, actual dates and baselines are not copied.
- The copies are selected afterwards, and one Ctrl+Z removes them all.

Please comment with your plan before starting.

## How to check it

Unit tests for the copy function (links inside and outside the block, subtasks kept), and duplicate a summary in the app to see the copy scheduled after it.
