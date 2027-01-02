---
title: Add a test for the Resource Sheet with no people
labels: good first issue
---

The Resource Sheet should show a clear message, not an empty table, when the plan has no people. Add a browser test that opens a new plan, opens the Resource Sheet, and checks the message and that there are no errors. Run `npm run e2e -- views` to check it.
