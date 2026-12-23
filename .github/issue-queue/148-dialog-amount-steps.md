---
title: Dialogs: ordinary amounts such as 4500500 or 7.6 hours are refused
labels: good first issue, bug
---

## What happens

Some number boxes in dialogs only accept round numbers. For any other value the browser shows "Please enter a valid value" and the dialog cannot be saved:

| Dialog | Field | Accepts only | Refuses, for example |
|---|---|---|---|
| Project information | Budget | Multiples of 1000 | 4500500 |
| Project information | Hours per working day | Multiples of 0.5 | 7.6 |
| Resource details | Cost per use | Multiples of 100 | 45 or 12.50 |

## Where

`SettingsDialog` and `ResourceDialog` in `src/components/Dialogs.tsx`. The `step` of an `<input type="number">` is not only for the arrows: inside a form, the browser also refuses values between the steps.

## What a fix could look like

- Use `step="any"` for these three fields. The arrows then change the value by 1.
- Keep `min` and `max`, so negative amounts and more than 24 hours are still refused.
- The boxes in the task details panel and the Resource Sheet are not in a form, so they don't have this problem.

## How to check it

- Save a budget of 4500500, 7.6 hours per day and a cost per use of 12.50. Open the dialogs again: the values are still there.
- A budget of -5 and 25 hours per day are still refused.
- Add a step for this to a browser test, for example in `e2e/editing.cjs`.
