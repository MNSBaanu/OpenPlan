---
title: Ask before deleting a saved version
labels: good first issue, bug
---

## What happens

In **File › Versions**, the bin button deletes a saved version at once. There is no question and no undo, so one wrong tap loses that copy of the plan for good. **Restore**, right next to it, does ask first.

## Where

`VersionsPage` in `src/components/Chrome.tsx`. `restore`, in the same function, shows how to ask with `ask(message, onOk, 'Restore')`.

## What a fix could look like

Ask something like: Delete "Before sprint 2"? This cannot be undone. Use **Delete** as the button text, and only delete and refresh the list after the user agrees.

The browser test "Versions: save, change, restore the first, delete" in `e2e/files.cjs` clicks the bin and expects the version to be gone. It needs one more step to accept the question: `await confirm(pg);`, as it already does after Restore.

## How to check it

Save two versions. Press the bin on one: **Cancel** keeps it, and **Delete** removes only that one. Then run `npm run e2e -- files`.
