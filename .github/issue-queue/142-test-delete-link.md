---
title: Add unit tests for deleting and linking tasks
labels: good first issue
---

## What to do

These functions in `src/lib/taskOps.ts` have no unit tests of their own: `deleteSelected`, `addLink` and `setPreds`. Add tests to `src/lib/taskOps.test.ts`. The `openPlan` and `task` helpers in that file open a small plan and read a task from it.

**`deleteSelected`**

- One task without subtasks is deleted at once.
- A summary task asks first. Nothing is deleted before the answer, and then its subtasks are deleted too. The question is in `S().dialog`, and `S().dialog.props.onOk()` answers it.
- Other tasks no longer have the deleted task as a predecessor.
- With nothing selected, nothing happens.

**`addLink`**

- It adds a finish-to-start link without lag.
- It refuses a link that makes a loop, and the plan does not change.
- It does not add the same link twice.

**`setPreds`**

- The text `1SS+2d` becomes the right link.
- A task that doesn't exist is refused or reported, and the plan stays valid.
- An empty text removes all links.

Read the functions first. When one behaves differently from this list, write down what it does and tell us in the pull request.

## How to check it

`npm test` passes. To see that a test works, change the rule it covers for a moment and check that it fails.
