---
title: Tell screen readers which view, report or option is selected
labels: good first issue, accessibility
---

## What happens

In several places the selected button only has another colour. A screen reader reads all the buttons in the same way, so you cannot hear which one is selected.

## Where

| Place | File |
|---|---|
| The list of reports | `src/views/ReportsView.tsx` (`rpt-nav`) |
| The view buttons in the status bar | `src/components/Chrome.tsx` (`sb-views`) |
| The pages in the File menu | `src/components/Chrome.tsx` (`bs-nav`) |
| **Day numbers** and **Dates** in the Network Diagram | `src/views/Diagrams.tsx` |
| **Show levels** in the WBS Chart | `src/views/Diagrams.tsx` |

## What a fix could look like

- Use `aria-current="page"` for the first three, because they open a page. Leave the attribute out for the other buttons.
- Use `aria-pressed` for the last two, as the **Table** and **Chart** buttons in `src/views/GanttView.tsx` do.

## How to check it

- In your browser's developer tools, look at the buttons in the Accessibility pane. Click another one: the state moves with it.
- Nothing looks different.
- Bonus: add a check for one of them to `e2e/views.cjs`.
