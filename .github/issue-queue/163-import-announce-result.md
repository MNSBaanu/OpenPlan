---
title: Import: tell screen readers what was found
labels: good first issue, accessibility
---

## What happens

In **File** › **Open** › **Import from Excel or CSV…**, a text appears below the box as soon as you paste a table: "Found 3 tasks and 2 resources…", which columns were not used, or an error. You can see it, but a screen reader says nothing, so people who use one don't know if it worked.

## Where

`ImportDialog` in `src/components/Dialogs.tsx`: the four paragraphs at the end.

## What a fix could look like

Put them in one element with `role="status"`. It must be on the page all the time, also when it is empty, because many screen readers only read changes in an element they already know. `FindBar` in `src/components/FindBar.tsx` does this for "2 of 5".

The dialog should look the same as before.

## How to check it

- In your browser's developer tools, look for the element with `role="status"` before and after you paste a table.
- If you can, try it with a screen reader (NVDA, VoiceOver or Orca), and say in your pull request which one.
- `npm run e2e -- files` passes. Add a step that checks that the text is inside the element.
