---
title: Add more unit tests for the count helper
labels: good first issue
---

`count(n, word, shown)` in `src/lib/count.ts` chooses the singular or plural word from the number shown on screen. The tests in `src/lib/count.test.ts` cover a few cases. Add tests for zero, fractions such as 2.5 days, and a value that is displayed as "1" but is not exactly 1, such as 1.02.

Run `npm test` to check that they pass.
