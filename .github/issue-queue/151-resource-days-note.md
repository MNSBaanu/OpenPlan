---
title: Resource Sheet: the working days note ignores the project's own week
labels: good first issue, bug
---

## What happens

The Resource Sheet shows a small note under people who have special working days. It always compares with Monday to Friday, not with the working week of the project. In a project that works from Sunday to Thursday:

- everyone gets the note "Sun Mon Tue Wed Thu", although nobody is special
- a person who works from Monday to Friday gets no note, although they are the exception

## Where

`ResourcesView` in `src/views/Sheets.tsx`: `r.workDays.join() !== '1,2,3,4,5'`.

## What a fix could look like

Compare with the working days of the project (`p.workDays`). Make sure both lists are in the same order before you compare them.

## How to check it

1. Open the sample project, then **Project** › **Project Information**. Tick Sunday, untick Friday and save.
2. Open the Resource Sheet: nobody has a note about working days.
3. Open the details of one person (the gear button) and give them Monday to Friday: only that person has the note.
4. In a project with a normal week, nothing changes.
