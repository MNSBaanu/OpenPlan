---
title: Add a unit test for weekday names in workDays when a plan is loaded
labels: good first issue
---

When a saved plan is opened, its working days are normalised, so a weekday stored as a name such as "Mon" should become the same value as a number. Add a unit test that opens a plan with weekday names and checks the working days. Run `npm test`.
