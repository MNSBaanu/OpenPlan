---
title: Dialogs: pressing Enter should confirm, not close
labels: good first issue, bug, accessibility
---

## What happens

When a dialog opens, the keyboard focus is on the **Close** button (×) in the corner. Pressing **Enter** straight away closes the dialog and nothing happens. For example, choose a template and press Enter: the template is not opened.

## Where

`Modal` in `src/components/Dialogs.tsx` opens every dialog with `showModal()`. The browser then puts the focus on the first button it finds, which is the Close button.

## What a fix could look like

After `showModal()`, move the focus:

- in a dialog with fields, to the first field
- in a question, such as "Clear the baseline?", to the main button
- in a dialog without a main button, leave it as it is

Deleting a saved version can't be undone, so that question should start on **Cancel**. For this, `ask` in `src/store.ts` can get one more optional setting.

## How to check it

1. Open a template and press Enter: the template opens.
2. Open **Project information**: the cursor is in the project name.
3. Delete a saved version and press Enter: the version is still there.
4. **Esc** still closes every dialog. Then run `npm run e2e`.
