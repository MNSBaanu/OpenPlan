---
title: Resource Usage: show the tasks behind a cell on phones and with the keyboard
labels: help wanted, enhancement, accessibility
---

## What happens

In **Resource Usage**, each cell shows how busy a person is in one week. The tasks behind the number are only in the tooltip, so you need a mouse to see them. On a phone, with the keyboard or with a screen reader you can't find out why a cell is red.

This one is a little bigger than our "good first issue" tasks.

## Where

`WorkloadView` in `src/views/Sheets.tsx`. The variable `title` has the text, and `tasks` has the names of the tasks. The table has the class `heat` in `src/styles.css`.

## What a fix could look like

- Put a button in every cell that has tasks. It looks like the cell does now.
- Pressing it shows a small panel below the table with the person, the week, the highest load, and the list of tasks. Pressing it again closes the panel.
- Choosing a task in the panel selects it and opens the task details, as `open` in `src/views/BoardView.tsx` does.
- Give each button a name for screen readers, such as "A. Perera, week of 5 Jan: 50%, 2 tasks".
- Cells without tasks stay as they are, and the tooltip can stay too.

## How to check it

Open the sample plan and go to **Resource Usage**. Try it with the mouse, with only the keyboard, and at the width of a phone (390 px), in light and dark mode. Then run `npm run e2e -- views`.
