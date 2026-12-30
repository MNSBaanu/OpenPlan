---
title: Resource details: a rate change on a date that doesn't exist is saved
labels: good first issue, bug
---

## What happens

In the details of a person, **Rate changes** takes a date and a new rate on each line. The date is not checked: `2026-02-31 45` and `2026-13-01 50` are both saved without a message, and the Resource Sheet then says "2 rate changes".

## Where

`ResourceDialog` in `src/components/Dialogs.tsx`. The line is only compared with a pattern of digits. Lines that don't fit the pattern go to `badRate`, and the message names them.

## What a fix could look like

Also check the date with `U.parseDate`, which returns `null` for a date that doesn't exist, and put such a line in `badRate`.

To make it easy to test, you can move the reading of the lines to a small function in its own file, as `src/lib/dateRanges.ts` does for vacations.

## How to check it

- Open **Resource Sheet**, press the settings button of a person, and type the two lines above. The message names them, and they are not saved.
- `2026-03-01 45` still works, and a mix of good and bad lines keeps the good ones.
- Add a unit test, or a step to `e2e/resource-days.cjs`.
