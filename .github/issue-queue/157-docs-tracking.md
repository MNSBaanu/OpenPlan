---
title: Write a short guide: how to track progress (docs/tracking.md)
labels: good first issue, documentation
---

## What is missing

There are guides for importing, exporting, dates and live sessions, but none for what comes after planning: following the progress of the work. Baseline, status date and earned value are hard to understand without an explanation.

## What the guide should explain

1. **Save a baseline**: what it is, when to save it, and where (**Project** › **Set Baseline**).
2. **Record progress**: % complete in the task details, the 0 to 100% buttons in the **Task** tab, **Mark on Track**, and the Task Board.
3. **The status date**: what it is for, where to set it, and that today is used when it is empty.
4. **See what is late**: what "Behind schedule", "Slipped" and "Misses deadline" mean in the report **Late & slipping tasks**.
5. **Earned value**: SPI and CPI in one or two plain sentences each, with a small example. Say that OpenPlan calculates the actual cost from % complete, because it does not record real spending.

## Tips

- Try every step in the sample project first, and describe what you see.
- Use short sentences and simple words, like the guide [How dates are calculated](https://github.com/MNSBaanu/OpenPlan/blob/main/docs/scheduling.md). One page is enough.
- The calculations are in `src/core/core.js`, if you want to check something.
- Add a link to the guide under **Documentation** in the `README.md`.
