---
title: Keyboard shortcut to move tasks up and down (Alt+Shift+↑ / ↓)
labels: good first issue, enhancement
---

## What happens

Tasks can be indented and outdented from the keyboard with Alt+Shift+→ / ←, but moving a task up or down needs the **Move Up** / **Move Down** buttons in the ribbon. There is no shortcut.

## Where

- `onKeyDown` in `src/App.tsx` handles Alt+Shift+→ / ← by calling `ops.indent(...)`.
- The ribbon buttons call `ops.move(-1)` and `ops.move(1)` (`src/lib/taskOps.ts`), in `src/components/Ribbon.tsx`.

## What a fix could look like

- In `onKeyDown`, next to the indent shortcut, call `ops.move(-1)` on Alt+Shift+↑ and `ops.move(1)` on Alt+Shift+↓, keeping the focused cell focused like the indent shortcut does.
- Add the shortcut to the button titles in the ribbon, the shortcut table in `README.md` and the shortcut list in the About dialog (`src/components/Dialogs.tsx`).

## How to check it

Select a task in the Gantt chart and press Alt+Shift+↑: it moves above the task before it, with its subtasks. Alt+Shift+↓ moves it back. Ctrl+Z undoes the move. An e2e step in `e2e/editing.cjs` would be welcome.
