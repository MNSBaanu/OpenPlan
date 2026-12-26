---
title: Add unit tests for the baseline and leveling commands
labels: good first issue
---

## What to do

These functions in `src/lib/taskOps.ts` have no unit tests of their own: `setBaseline`, `clearBaseline`, `levelAll` and `clearLeveling`. Add tests to `src/lib/taskOps.test.ts`. Other tests in that file show how to open a small plan and read a task from it.

**`setBaseline`**

- Without a baseline, it saves one at once. A plan with the status "Draft" becomes "Baselined"; another status, such as "Approved", stays.
- With a baseline, it asks first. The question is in `S().dialog`, and `S().dialog.props.onOk()` answers it. Before the answer, the old baseline is still there.

**`clearBaseline`**

- It asks first, and removes the baseline after the answer.

**`levelAll`**

- Two tasks at the same time for one person at 100%: one of them gets a delay (`levelDelay`), and the message says how many tasks moved.
- Without a conflict nothing changes, and the message says that there is nothing to level.

**`clearLeveling`**

- It sets every delay back to 0.

Read the functions first. When one behaves differently from this list, write down what it does and tell us in the pull request.

## How to check it

`npm test` passes. To see that a test works, change the rule it covers for a moment and check that it fails.
