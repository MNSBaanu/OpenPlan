---
title: Mac: show ⌘ instead of Ctrl in the list of keyboard shortcuts
labels: good first issue, enhancement
---

## What happens

Most shortcuts already work with the **⌘** key on a Mac, but **File › About › Keyboard shortcuts and help** only says **Ctrl**. Mac users can't tell that ⌘S or ⌘Z works.

## Where

- `SHORTCUTS` in `src/components/Dialogs.tsx` is the list.
- `src/App.tsx` handles the keys. `mod` there is true for both Ctrl and ⌘.
- **Ctrl+F1** is different: it is handled in `src/components/Ribbon.tsx` and only works with Ctrl.

## What a fix could look like

- Add a small function that says whether the device is a Mac, iPhone or iPad, for example from `navigator.platform`.
- On those, show **⌘** in place of **Ctrl**, but only for the shortcuts that work with ⌘. Leave Ctrl+F1 as it is.
- Nothing changes on Windows and Linux.

If you don't have a Mac, you can still do this one. Write the check so that it takes the platform text as input, and test it with a unit test.

## How to check it

The list shows ⌘ on a Mac and Ctrl elsewhere. In Chrome you can try it by overriding `navigator.platform` in the console before opening the dialog.
