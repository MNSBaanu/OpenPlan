---
title: Resource details: a person can be saved with no working days
labels: good first issue, bug, accessibility
---

## What happens

In the details of a person, you can untick all the working days and save. The person is then never available, which makes them overallocated on every task. **Project information** refuses this with "Choose at least one working day."

There is a second problem in the same place: all the day checkboxes sit inside one outer label. Labels must not be nested, and a click on the words "Working days" ticks or unticks Monday.

## Where

`ResourceDialog` in `src/components/Dialogs.tsx`. `SettingsDialog`, in the same file, does both things right.

## What a fix could look like

- Refuse to save when no day is ticked, with the same message, and keep the dialog open. This is only for resources of the kind Work, because the others have no working days.
- Use a `div` instead of the outer `label`, as `SettingsDialog` does. Give the group of checkboxes a name for screen readers with `role="group"` and `aria-label="Working days"`.

## How to check it

- Untick all days and save: the message appears and the dialog stays open.
- Click the words "Working days": nothing changes.
- A material or cost resource can still be saved.
