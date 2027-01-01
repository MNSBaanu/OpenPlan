---
title: Rename the count parameter in recurringDates so it does not hide the count helper
labels: good first issue, enhancement
---

In `src/lib/taskOps.ts`, `recurringDates` has a parameter named `count`. That name hides the `count` helper imported from `src/lib/count.ts` inside the function. It works today, but it makes the code harder to read.

Rename the parameter, for example to `occurrences`, and update its callers. Run `npm run typecheck` and `npm test`.
