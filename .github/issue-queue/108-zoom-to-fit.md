---
title: Zoom the Gantt timescale to fit the whole project
labels: help wanted, enhancement
---

## What happens

The status bar has a timescale zoom slider with fixed steps. There is no way to see the whole project at once, which is what most people want when they first open a plan or print a summary.

## Where

- The zoom levels are `ZOOMS` in `src/store.ts` (day, week, month, quarter). The slider is in the status bar in `src/components/Chrome.tsx` and sets `st.zoom` with `st.setUI({ zoom })`.
- The chart geometry is built in `src/views/GanttView.tsx` and `src/core/charts.js`.

## What a fix could look like

- A **Fit** button next to the zoom slider that picks the closest zoom level at which the project, from start to finish, fits the visible chart width, and scrolls to the start.
- If even the widest level does not fit, use the widest level.

Please comment with your plan before starting, as there may be a better approach than picking from the fixed levels.

## How to check it

Open a long plan and a short plan and press **Fit**: the whole project is visible in both, without scrolling.
