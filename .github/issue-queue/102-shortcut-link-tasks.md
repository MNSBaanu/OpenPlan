---
title: Keyboard shortcuts to link and unlink tasks (Ctrl+F2 / Ctrl+Shift+F2)
labels: good first issue, enhancement
---

## What happens

Linking the selected tasks, and unlinking them, is only possible with the ribbon buttons. People coming from Microsoft Project expect Ctrl+F2 to link the selected tasks and Ctrl+Shift+F2 to unlink them.

## Where

- The ribbon buttons call `ops.linkSelected` and `ops.unlinkSelected` (`src/lib/taskOps.ts`), in `src/components/Ribbon.tsx`.
- Keyboard shortcuts are handled in `onKeyDown` in `src/App.tsx`.

## What a fix could look like

- In `onKeyDown`, while the Gantt view is open, call `ops.linkSelected()` on Ctrl+F2 (Cmd+F2 on a Mac) and `ops.unlinkSelected()` on Ctrl+Shift+F2.
- Add the shortcuts to the button titles, the shortcut table in `README.md` and the About dialog (`src/components/Dialogs.tsx`).

## How to check it

Select two tasks and press Ctrl+F2: the second task gets the first as its predecessor. Press Ctrl+Shift+F2: the link is removed. Ctrl+Z undoes each step.
