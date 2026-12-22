---
title: Cost & budget: the cost index says "Behind" when the project is over cost
labels: good first issue, bug
---

## What happens

With a baseline set, the **Cost & budget** view shows two indexes with a small label under each: the **Schedule index (SPI)** and the **Cost index (CPI)**. Both use the same words, "Slightly behind" and "Behind". That is right for the schedule, but a low cost index means the work costs more than planned, not that it is behind.

## Where

`Health` in `src/views/BudgetView.tsx`. It is used twice, for `ev.spi` and `ev.cpi`.

## What a fix could look like

Let `Health` take the words to show, and use "Slightly over cost" and "Over cost" for the cost index. Keep the colours, the limits (1 and 0.9) and the schedule words as they are. "On or better" is fine for both.

## How to check it

1. Open the sample plan and choose **Project › Set Baseline**.
2. Mark a task 100% complete, then give it a large fixed cost in the details panel.
3. Open **Cost & budget**. The label under **Cost index (CPI)** talks about cost, and the one under **Schedule index (SPI)** still talks about being behind.
