---
title: Write a short guide: keep your work safe (docs/saving.md)
labels: good first issue, documentation
---

## What happens

OpenPlan saves the plan in the browser, not on a server. New users often don't know what that means for them: where the plan is, what deletes it, and how to get an older one back.

## Where

A new file `docs/saving.md`. `docs/tracking.md` is a good example for the length and the style.

## What the guide could explain

- The plan is saved automatically, in this browser on this computer only. Deleting browser data deletes it.
- How to save a file with **File** › **Save**, and open it again on another computer
- **Versions**: how to save one, how to go back, and that up to 30 are kept
- **Undo**, and **File** › **Open** › **Restore Previous Project**: when each one helps
- The reminder to save a file, and what **Not now** does
- What is different in a live session, with a link to `docs/live-sessions.md`

Please try each step in the app before you write it down. The code is in `src/store.ts`, `src/lib/versions.ts` and `src/lib/backup.ts`, if you want to check something. `docs/export.md` already explains the file formats, so a link to it is enough.

## How to check it

- Someone who has never used OpenPlan can follow it.
- The names of the menus and buttons are the same as in the app.
- Add a link to the guide under **Documentation** in the `README.md`.
