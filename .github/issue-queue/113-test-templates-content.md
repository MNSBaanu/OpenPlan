---
title: Check that every starter template has a milestone and sensible durations
labels: good first issue
---

## What happens

The template test in `src/lib/features.test.ts` checks that each template schedules without loops or broken links. It does not check what makes a template useful: that it ends with a milestone, and that no task has a zero or very long duration by mistake.

## What to do

Extend the `templates` tests so that, for every template in `src/lib/templates.ts`:

- At least one task is a milestone.
- Every task that is not a milestone or a summary has a duration between 0.5 and 60 days.
- The first task is at outline level 1, and no task is more than one level deeper than the task before it.
- Template ids are unique.

If a template fails, fix the template in the same pull request.

## How to check it

`npm test` passes, and the new checks fail if you add a task with a duration of 0 to a template.
