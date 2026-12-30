---
title: Add unit tests for inserting a project into another one
labels: good first issue
---

## What happens

With **Project** › **Subproject** you can insert a saved project into the open plan. The function that does this gives all tasks and people new numbers and has to keep links, people and custom fields together. It has no unit tests.

## Where

`insertProject` in `src/core/io.js`, called as `OP.io.insertProject(p, sub)`. It changes `p` and returns the number of the new summary task and a list of warnings.

## What a fix could look like

A new file `src/core/insert-project.test.ts` that checks:

- the plan gets one new summary task with the name of the inserted project, and the inserted tasks are one level below it
- the tasks that were there before stay the same
- no two tasks or people have the same `uid`
- links between inserted tasks point to the new tasks
- a person with the same name in both plans is used once, and their tasks point to that person
- "Reports to" still points to the right person
- a custom field with the same name and type is used again, and the values are kept
- the warnings for a baseline and for holidays that were not added

`OP.model.blank()`, `OP.model.newTask` and `OP.demo()` are useful for making plans. `src/core/core.test.ts` shows how other tests do it.

If you find a mistake in the function, please describe it in the pull request.

## How to check it

`npm test` passes. To see that a test works, change the rule it covers for a moment and check that it fails.
