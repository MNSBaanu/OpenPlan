---
title: Add a unit test for the date format used in the CSV export
labels: good first issue
---

The CSV export writes dates in one fixed format. Add a unit test that exports a plan with a few dates, including one at the start and one at the end of a month, and checks the written text. Run `npm test`.
