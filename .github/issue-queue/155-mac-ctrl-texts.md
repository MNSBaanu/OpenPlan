---
title: Mac: show ⌘ instead of Ctrl in tooltips and messages
labels: good first issue, enhancement
---

## What happens

On a Mac, the list of shortcuts in the About dialog shows ⌘. Many other texts still say Ctrl, for example "Save (Ctrl+S)", "Press Ctrl+C to copy the selected link." and "(Ctrl+Z undoes it)".

## Where

`modKeyLabel()` in `src/lib/shortcuts.ts` returns `⌘` on a Mac and `Ctrl` everywhere else. These files still have a fixed Ctrl in their texts:

- `src/components/Chrome.tsx`: Save, Undo and Redo in the title bar, and the Save tile in the File menu
- `src/components/Ribbon.tsx`: link, unlink and Find Task
- `src/components/Dialogs.tsx`: the two "Press Ctrl+C" messages
- `src/components/Drawer.tsx`: the comment box
- `src/views/ReportsView.tsx`: the message when a table could not be copied
- `src/lib/taskOps.ts`: the two "undoes it" messages

## What a fix could look like

Use `modKeyLabel()` in these texts. Leave **Ctrl+F1** (hide or show the toolbar) as it is: that shortcut uses the Ctrl key on a Mac too.

## How to check it

- On a Mac, the texts show ⌘. On Windows and Linux nothing changes.
- No Mac? In Chrome's developer tools, run `Object.defineProperty(navigator, 'platform', { get: () => 'MacIntel' })` in the console, and then go to another view and back, so that the texts are drawn again.
- `npm test` and `npm run e2e -- editing` pass.
