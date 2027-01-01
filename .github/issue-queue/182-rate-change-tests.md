---
title: Add unit tests for rate change lines with blank lines and impossible dates
labels: good first issue
---

`parseRateChanges` reads the rate lines typed in the resource details dialog. Add unit tests for blank lines between rates, lines with extra spaces, and dates that do not exist, such as 2026-02-31. Check that each bad line is reported and that the good lines are kept.

Run `npm test` to check that the tests pass.
