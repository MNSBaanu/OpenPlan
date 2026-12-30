---
title: Task details: the Work field refuses text without saying why
labels: good first issue, enhancement
---

## What happens

Select a task that has a person, and type `lots` in **Work (hours)**. The old number comes back and nothing explains why. The **Duration** field next to it shows a message with examples when it can't read the text.

A negative number is not refused: `-5` turns the work into 0 hours, also without a message.

## Where

The field **Work (hours)** in `src/components/Drawer.tsx`.

## What a fix could look like

Show a message such as "Enter the work in hours, for example 16 or 7.5." for text and for negative numbers, and keep the old value. The field **Duration** just above it shows how.

## How to check it

- `lots`, an empty field and `-5` show the message, and the work and the duration stay as they were.
- `16`, `7.5` and `0` still work.
- A task without a person still shows "Assign a person to this task before entering work."
- Add a step to `e2e/editing.cjs` if you can, and run it with `npm run e2e -- editing`.
