---
title: Holidays and vacations: allow a range of dates
labels: help wanted, enhancement
---

## What happens

Holidays and vacations are typed one date per line. For two weeks of vacation, that is 10 to 14 lines.

This one is a little bigger than our "good first issue" tasks.

## Where

`parseDates` in `src/components/Dialogs.tsx`. It is used for the holidays in **Project information** and for the vacations of a person.

## What a fix could look like

- Accept a range, written `2026-12-24..2027-01-02`, as well as single dates. Both days are included.
- Save every day of the range as its own date, as now. The file format and the calculation stay the same.
- Report a range as invalid when a date is wrong, when it ends before it starts, or when it is longer than 366 days.
- Remove double dates and sort the list.
- Explain the range in the text above both boxes.

Move `parseDates` to its own file in `src/lib/`, so that it can be tested.

## How to check it

- Unit tests: a single date, a range over New Year, a range that ends before it starts, a range that is too long, and a date that is both alone and in a range.
- In the app, give a person a range as vacation. **Resource Usage** shows them as not available in those weeks.
