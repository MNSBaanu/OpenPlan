# Tracking progress

A plan only helps if you compare it with what actually happened. OpenPlan tracks progress with four ideas: a **baseline** (the approved plan), **% complete** on each task, a **status date** (the date your update is true as of), and **earned value**, which turns those into schedule and cost indicators.

## 1. Set a baseline before work starts

Once the plan is agreed, save it as the baseline. The baseline is your fixed reference point: later, variance is the difference between the baseline dates and costs and where the work really is.

Do not quietly move the baseline when things slip — that erases the very variance you want to see. Only re-baseline when a change has been approved, such as added scope, and keep a note of why.

## 2. Update % complete

% complete should describe physical progress, not time spent. A task that has used half its duration is not necessarily half done.

- For short tasks, keep it simple: 0% until finished, then 100%.
- For longer tasks, agree milestones in advance (for example, "draft ready" = 50%) and only claim each step when it is reached.
- Be wary of tasks that sit at 90% for weeks. If the last 10% keeps growing, the estimate — not just the progress — needs revisiting.

% complete also drives earned value, so an optimistic % makes every indicator below look better than it is.

## 3. Set the status date

The status date (also called the data date) is the cut-off for your update: everything you report should be true as of that date, no earlier and no later.

- Record actual start and finish dates for work that has happened.
- For work in progress, update % complete and the remaining duration as of the status date.
- Do not claim progress planned for after the status date, and do not leave finished work sitting at less than 100%.

Updating everything to the same status date keeps the Gantt chart, the remaining work, and the earned value figures consistent with each other.

## 4. Read earned value: SPI and CPI

Earned value compares three amounts, all as of the status date:

| Term | Meaning |
| --- | --- |
| Planned value (PV) | Budgeted cost of the work that was scheduled to be done by now |
| Earned value (EV) | Budgeted cost of the work that is actually done (% complete × budget) |
| Actual cost (AC) | What the completed work really cost |

From these, OpenPlan derives two ratios:

- **SPI = EV ÷ PV** — schedule performance. Below 1 means behind schedule; above 1 means ahead.
- **CPI = EV ÷ AC** — cost performance. Below 1 means over budget; above 1 means under budget.

For example, if PV is 10,000, EV is 8,000, and AC is 10,000, then SPI is 0.8 and CPI is 0.8: the project has earned less work than planned by the status date, and that work cost more than budgeted. The fix is different in each case — SPI points at sequencing, resources, or scope; CPI points at rates, rework, or estimates — which is why the two are reported separately.

## A simple weekly routine

1. Set the status date to today (or your reporting day).
2. For each active task, record actual starts/finishes, update % complete, and revise the remaining duration.
3. Compare the forecast finish with the baseline and look at the tasks driving any slip, especially on the critical path.
4. Check SPI and CPI. If either is below 1, note the cause and the corrective action while it is still small.
5. Only re-baseline if an approved change alters the plan itself.

Done consistently, this takes minutes and gives you an early warning instead of a late surprise.
