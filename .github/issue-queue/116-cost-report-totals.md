---
title: Cost overview report: fill in the empty totals
labels: good first issue, enhancement
---

## What happens

The **Cost overview** report has a **Total** row, but four of its cells are always empty: **Fixed cost**, **Variance**, **Actual** and **Remaining**. Readers have to add them up themselves.

## Where

The `cost` report in `src/views/ReportsView.tsx`. The total row is the `foot` of the table.

## What a fix could look like

- **Fixed cost**: the sum of `fixedCost` over all tasks.
- **Variance**: `st.s.totalCost - st.s.ev.bac`, only when the plan has a baseline.
- **Actual**: `st.s.ev.acwp`.
- **Remaining**: the total cost minus the actual cost.

Be careful with sums over the rows: a summary row already includes its subtasks, so adding both counts them twice. The two values from `st.s` above are already correct.

## How to check it

Open the sample plan, set a baseline, mark a few tasks 50% complete and give one a fixed cost. Open **Cost overview**: Actual plus Remaining equals Total cost. Without a baseline, Variance stays empty.
