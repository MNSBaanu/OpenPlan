---
title: Explain the colours and lines of the Gantt chart in a legend
labels: good first issue, enhancement
---

## What happens

The Gantt chart uses several colours and marks: normal and critical tasks, summary bars, milestones, progress, baselines and the today line. There is no legend, so new users have to guess what they mean, and a printed chart cannot be read without knowing them.

## What a fix could look like

- A small **Legend** popover, opened from a button in the Gantt view or the View tab, that shows each mark with a one-line explanation. Reuse the colours from the variables at the top of `src/styles.css`, so it matches the chart in light and dark mode.
- Only list the marks that are switched on (for example, baselines only when the plan has a baseline).

## How to check it

Open the demo plan, open the legend, and check each entry against the chart, in light and dark mode.
