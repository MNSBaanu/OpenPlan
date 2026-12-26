---
title: Write a short guide: people, costs and leveling (docs/resources.md)
labels: good first issue, documentation
---

## What is missing

There are guides for importing, exporting, dates and live sessions, but none for people and costs. Kinds of resources, units and leveling are hard to understand without an explanation.

## What the guide should explain

1. **Three kinds of resources**: Work (people), Material and Cost, with one example of each.
2. **Add someone**: the Resource Sheet, the hourly rate, and what "Max %" means.
3. **Assign people to a task**: in the task details, and what 50% means there.
4. **Days off**: working days and vacations, in the details of a person. Holidays for everybody are in **Project** › **Project Information**.
5. **Too much work**: what "Overallocated" means, and how to find it in **Resource Usage** and with **Next Overallocation**.
6. **Leveling**: what **Level All** changes, what it cannot move, and how to go back with **Clear Leveling**.

## Tips

- Try every step in the sample project first, and describe what you see.
- Use short sentences and simple words, like the guide [How dates are calculated](https://github.com/MNSBaanu/OpenPlan/blob/main/docs/scheduling.md). One page is enough.
- The calculations are in `src/core/core.js`, if you want to check something.
- Add a link to the guide under **Documentation** in the `README.md`.
