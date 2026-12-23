---
title: Two browser tests fail on a Mac
labels: good first issue, bug
---

## What happens

On macOS, `npm run e2e -- editing` and `npm run e2e -- task-tools` each have a failing test, also without any changes. They pass on Linux, so GitHub's checks do not show it. The app itself is fine: only the tests press keys that do something else on a Mac.

Found by @theAtlantic-zza in #199. You need a Mac for this one.

## Where

| File | Test | What it does | On a Mac |
|---|---|---|---|
| `e2e/editing.cjs` | "Backspace (the Mac delete key) deletes the selected task…" | Presses `End` to go to the end of the task name | `End` does not move the cursor in a text box; ⌘→ does |
| `e2e/task-tools.cjs` | "Ctrl+F2 links the selected tasks…" | Ctrl-clicks a second task to select it too | Ctrl-click is a right-click; ⌘-click selects |

## What a fix could look like

- For the click, use `modifiers: ['ControlOrMeta']`. Playwright then uses ⌘ on a Mac and Ctrl everywhere else.
- For `End`, press `Meta+ArrowRight` when `process.platform === 'darwin'`, and `End` otherwise. Don't use `ControlOrMeta+ArrowRight`: on Linux and Windows that moves by one word, not to the end.
- `e2e/collab-cells.cjs` also presses `End` in a text box. Check whether it needs the same change.

## How to check it

1. On your Mac, `npm run e2e -- editing` and `npm run e2e -- task-tools` fail before your change and pass after it.
2. Run `npm run e2e` once, and say in your pull request whether any other test fails on your Mac.
3. GitHub's checks run the same tests on Linux, so they show that nothing broke there.
