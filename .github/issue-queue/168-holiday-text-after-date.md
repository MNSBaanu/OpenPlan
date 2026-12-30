---
title: Holidays and vacations: "2026-12-24-2026-12-26" is accepted as one day
labels: good first issue, bug
---

## What happens

The boxes for holidays and vacations accept a date or a range with two dots, such as `2026-12-24..2026-12-26`. If you type a hyphen instead, nothing complains:

- `2026-12-24-2026-12-26` is saved exactly like that, and counts as one day off. The other two days stay working days.
- `2026-12-28to2026-12-30` and `2026-11-02x` are accepted too.

There should be a message, as there is for other dates that can't be read.

## Where

`parseDateRanges` in `src/lib/dateRanges.ts`. It checks a date with `U.parseDate`, which only looks at the first ten characters. Please leave `parseDate` as it is: other code also gives it a date with a time behind it.

## What a fix could look like

Accept a date only when it is exactly `YYYY-MM-DD`, for single dates and for both ends of a range. Everything else goes to the `bad` list, so the message that is there already names it.

## How to check it

- Open **Resource Sheet**, press the settings button of a person, and type the examples above under **Vacations**. The message names them, and they are not saved.
- Do the same with the holidays in **Project** › **Project Information**.
- Dates and ranges with two dots still work.
- Add unit tests to `src/lib/dateRanges.test.ts`.
