---
title: Choose the start date when opening a template
labels: help wanted, enhancement
---

## What happens

A plan made from a template always starts today. For a wedding, an event or a house move the start is usually another day, so the user has to know that it can be changed in Project information.

This one is a little bigger than our "good first issue" tasks.

## Where

- `openTemplate` in `src/lib/actions.ts` asks before it replaces the plan.
- `fromTemplate` in `src/lib/templates.ts` builds the plan. The start date is `p.start`, written as `YYYY-MM-DD`.
- The dialogs are in `src/components/Dialogs.tsx`. `RecurringDialog` is a good example of a small one with a date field.

## What a fix could look like

- Replace the question with a small dialog that has a **Start date** field, filled in with today.
- Give `fromTemplate` an optional start date. Without it, it works as it does now.
- Keep the sentence that says the current plan can be restored.
- Pressing Enter straight away gives the same plan as today.

## How to check it

Open the Wedding template with a start date two months from now: the first task starts on that day, or on the next working day. Add a unit test for `fromTemplate` with a start date, and run `npm run e2e`, because some browser tests may open a template.
