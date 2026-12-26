---
title: Open a project by dropping its file on the window
labels: help wanted, enhancement
---

## What is missing

In many programs you can drag a file from a folder onto the window to open it. OpenPlan does not do this yet: a file you drop on the page is handled by the browser, which may leave OpenPlan or download the file.

## What it could look like

- Dropping an `.openplan`, `.json` or `.xml` file anywhere on the planner opens it, with the same messages as **File** › **Open**.
- The plan that was open can be brought back with **File** › **Open** › **Restore Previous Project**, as with the other ways to open a file.
- While a file is over the window, show that it can be dropped, for example with a border.
- Only react to files. Moving a card on the Task Board also uses drag and drop, and must work as before.

## Where

- `pickFile` in `src/lib/actions.ts` reads a chosen file: it checks the size, reads the text and opens the project. The part that reads the file can be shared.
- `App` in `src/App.tsx` is a good place to listen for `dragover` and `drop`. In both, `e.dataTransfer.types.includes('Files')` tells you if it is a file.
- The Task Board is in `src/views/BoardView.tsx`.

## How to check it

- Drop a project file, a Microsoft Project XML file, and a picture: the picture gives a clear message, and the plan stays.
- Drop a file while you are in a live session: the plan stays, and a message says that you have to leave the session first.
- Move a card on the Task Board.
- `npm run e2e -- files` and `npm run e2e -- views` pass.
