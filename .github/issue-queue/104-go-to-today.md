---
title: "Go to today" button for the Gantt chart
labels: good first issue, enhancement
---

## What happens

The Gantt chart draws a line for today, but on a long plan there is no quick way to scroll to it. **Scroll to Task** scrolls to the selected task, or to the project start when nothing is selected.

## Where

- `scrollToSelected` in `src/views/GanttView.tsx` scrolls the chart with `chartEl.scrollLeft = chartGeom.X(day) - 60`.
- The **Scroll to Task** button is in `src/components/Ribbon.tsx`.
- Today is `OP.util.todayDn()`.

## What a fix could look like

- Add a `scrollToToday` next to `scrollToSelected` that uses `chartGeom.X(U.todayDn())`.
- Add a **Today** button next to **Scroll to Task** in the ribbon.
- When today is before the project start or after its finish, scroll to the nearest end and show a short toast, for example "Today is before the project starts."

## How to check it

Open a demo plan, scroll the chart far to the right, and press **Today**: the today line comes into view near the left edge.
