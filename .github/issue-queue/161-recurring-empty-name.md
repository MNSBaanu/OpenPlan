---
title: Recurring task: a name with only spaces does nothing, without a message
labels: good first issue, bug
---

## What happens

Open **Task** › **Recurring Task…**, type only spaces as the name and press **Create**. Nothing happens: the dialog stays open, no task is made and there is no message. An empty name does get a message from the browser, because the field is required.

## Where

`RecurringDialog` in `src/components/Dialogs.tsx`: `if (!name || first == null) return false;`

## What a fix could look like

Say what is wrong before returning `false`, for example "Give the recurring task a name.". `st.toast(text, true)` shows an error, and other dialogs in this file use it for the same reason (look for "Choose at least one working day."). Give the date a message of its own too.

## How to check it

- A name with only spaces shows the message, and the dialog stays open with everything you typed.
- A normal name still works.
- Add a step to `e2e/task-tools.cjs` if you can, and run it with `npm run e2e -- task-tools`.
