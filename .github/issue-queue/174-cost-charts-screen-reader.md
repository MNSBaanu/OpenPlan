---
title: Cost & Budget: give the two charts a name for screen readers
labels: good first issue, accessibility
---

## What happens

**Cost & Budget** has two charts: the cost of each month, and the total cost over time next to the budget. A screen reader gets no name for them. It only finds loose numbers and month names from the axes.

## Where

`costChart` in `src/core/charts.js`. It starts the picture with `svgOpen(W, H, 'cost-svg')`. The charts are shown in `src/views/BudgetView.tsx`.

## What a fix could look like

Give each picture `role="img"` and an `aria-label` that says what the chart shows, for example:

- "Monthly cost, Jan 26 to Jun 26. Highest: Mar 26, Rs. 450,000."
- "Cumulative cost, Jan 26 to Jun 26: Rs. 1,900,000 in total. Budget: Rs. 2,000,000."

Leave out the budget when it is not set. Use `U.money` for amounts, and `esc` for every text you put in the picture: the currency symbol is typed by the user.

## How to check it

- Open the sample project and go to **Cost & Budget**. In the browser's developer tools, the accessibility panel shows the names. If you have a screen reader, try that too.
- Nothing changes on the screen.
- Add a test to `src/core/charts-a11y.test.ts`. `npm test` passes.
