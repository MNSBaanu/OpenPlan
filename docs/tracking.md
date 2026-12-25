# Tracking progress

A plan only helps if you compare it with what actually happened. OpenPlan tracks progress with four ideas: a **baseline** (the approved plan), **% complete** on each task, a **status date** (the date your update is true as of), and **earned value**, which turns those into schedule and cost indicators.

## 1. Set a baseline before work starts

Once the plan is agreed, save it as the baseline with **Project › Set Baseline**. The baseline is your fixed reference point: later, variance is the difference between the baseline dates and costs and where the work really is.

Do not quietly move the baseline when things slip — that erases the very variance you want to see. Only re-baseline when a change has been approved, such as added scope, and keep a note of why.

## 2. Update % complete

% complete should describe physical progress, not time spent. A task that has used half its duration is not necessarily half done.

Select the task and use the **0–100% buttons on the Task tab** to set its % complete. If a task is progressing as planned, **Mark on Track** on the Task tab records that quickly. You can also move and update tasks on the **Task Board**, which is handy for a quick pass over everything in progress.

- For short tasks, keep it simple: 0% until finished, then 100%.
- For longer tasks, agree milestones in advance (for example, "draft ready" = 50%) and only claim each step when it is reached.
- Be wary of tasks that sit at 90% for weeks. If the last 10% keeps growing, the estimate — not just the progress — needs revisiting.

If the work will take longer or finish sooner than planned, change the task's **Duration** to reflect the new total estimate. OpenPlan does not track a separate "remaining duration" figure, so adjusting Duration (together with % complete) is how you show that a task needs more or less time than originally planned.

% complete also drives earned value, so an optimistic % makes every indicator below look better than it is.

## 3. Set the status date

The status date (also called the data date) is the cut-off for your update: everything you report should be true as of that date, no earlier and no later. Set it with **Project › Status Date**. If you leave the status date empty, OpenPlan uses today.

- Record actual start and finish dates for work that has happened.
- For work in progress, update % complete as of the status date, and change Duration if the total time needed has changed.
- Do not claim progress planned for after the status date, and do not leave finished work sitting at less than 100%.

Updating everything to the same status date keeps the Gantt chart, the remaining work, and the earned value figures consistent with each other.

## 4. Read earned value: SPI and CPI

Earned value compares three amounts, all as of the status date:

| Term | Meaning |
| --- | --- |
| Planned value (PV) | Budgeted cost of the work that was scheduled to be done by now |
| Earned value (EV) | Budgeted cost of the work that is actually done (% complete × budget) |
| Actual cost (AC) | Current planned cost × % complete |

Note what AC means here: OpenPlan calculates it as the task's current planned cost multiplied by % complete. It does **not** record real spending — there is no place to enter invoices or actual money spent — so AC is a derived figure based on the current plan, not a record of what the work truly cost in cash terms. A consequence is that CPI only moves away from 1 when the current planned cost differs from the baseline cost; if the plan has not changed, AC tracks EV and CPI stays at 1 even if the work is late.

From these, OpenPlan derives two ratios:

- **SPI = EV ÷ PV** — schedule performance. Below 1 means behind schedule; above 1 means ahead.
- **CPI = EV ÷ AC** — cost performance. Below 1 means the current planned cost has grown relative to the baseline for the work done; above 1 means the opposite.

For example, take a 10-day task with a baseline cost of 1,600. Halfway through, the status date is at day 5, so PV is 800. The task is 40% complete, so EV = 40% × 1,600 = 640, and SPI = 640 ÷ 800 = **0.80**: it is behind schedule. Now suppose the task is re-estimated to 12 days, so its current planned cost rises to 1,920. Then AC = 40% × 1,920 = 768, and CPI = 640 ÷ 768 ≈ **0.83**. SPI points at sequencing, resources, or scope; CPI here points at the growth in planned cost since the baseline — which is why the two are reported separately.

## 5. Late & slipping tasks report

After updating progress, open the **Late & slipping tasks** report to see which tasks need attention. Each listed task is labelled with the problem the report found:

- **Behind schedule** — by the status date, the task has earned less progress than the baseline planned for it (its % complete is behind where it should be by now).
- **Slipped** — the task's forecast finish is later than its baseline finish, so it is expected to end after the date originally agreed.
- **Misses deadline** — the task's forecast finish falls after its deadline, so it will not meet that fixed date unless something changes.

A task can carry more than one label. Work through the report from the top:

1. Check whether each listed task's % complete and Duration are up to date — sometimes the report is only telling you the update is stale.
2. For genuinely slipping tasks, decide what will change: more resource, less scope, resequencing, or an approved change to the plan.
3. Pay most attention to slipping tasks on or near the critical path, because those move the project finish date.

Reviewing this report each week turns earned value from a pair of ratios into a concrete list of tasks to act on.

## A simple weekly routine

1. Set the status date with **Project › Status Date** (or leave it empty to use today).
2. For each active task, record actual starts/finishes and update % complete using the Task tab's 0–100% buttons, Mark on Track, or the Task Board; change Duration if the total time needed has changed.
3. Open the **Late & slipping tasks** report and compare the forecast finish with the baseline, especially on the critical path.
4. Check SPI and CPI. If either is below 1, note the cause and the corrective action while it is still small.
5. Only re-baseline (**Project › Set Baseline**) if an approved change alters the plan itself.

Done consistently, this takes minutes and gives you an early warning instead of a late surprise.
