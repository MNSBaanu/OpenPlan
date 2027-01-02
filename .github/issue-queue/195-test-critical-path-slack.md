---
title: Add a unit test for slack on the critical path
labels: good first issue
---

Tasks on the critical path have no slack, and other tasks have slack that is shown in the schedule. Add a unit test with one late task and one early task, and check that the late task has zero slack and the early task has the right amount. Run `npm test`.
