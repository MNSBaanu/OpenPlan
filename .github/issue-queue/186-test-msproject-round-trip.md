---
title: Add a round-trip test for the Microsoft Project baseline
labels: help wanted
---

OpenPlan can save the baseline in a Microsoft Project XML file (#241). Add a test that saves a plan with a baseline, opens the file again, and checks that the baseline dates and durations are the same. Run it with `npm test`.
