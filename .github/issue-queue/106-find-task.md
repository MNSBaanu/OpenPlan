---
title: Find a task by name in the Gantt view
labels: help wanted, enhancement
---

## What happens

On a plan with many tasks there is no way to find a task by name. The browser's own Ctrl+F only finds text that is on screen, and the task names are inside input fields.

## What a fix could look like

- A small search box (in the ribbon, or opened with Ctrl+F while the Gantt view is open) that selects the next task whose name contains the text, ignoring case.
- Enter goes to the next match and Shift+Enter to the previous one, wrapping around. Collapsed summaries are expanded so the match is visible.
- The selected row is scrolled into view, and the chart scrolls to it like **Scroll to Task** (`scrollToSelected` in `src/views/GanttView.tsx`).
- Escape closes the box.

Please comment with your plan before starting, as this touches the ribbon and keyboard handling (`src/App.tsx`, `src/components/Ribbon.tsx`).

## How to check it

Open the demo plan, search for part of a task name, and press Enter a few times: each match is selected and scrolled into view in turn. An e2e test would be welcome.
