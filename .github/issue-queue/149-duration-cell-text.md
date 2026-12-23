---
title: Gantt table: a duration typed as 3 keeps showing 3 instead of 3d
labels: good first issue, bug
---

## What happens

Type `3` in a Duration cell of the Gantt table and press Enter. The duration is saved correctly, but the cell keeps showing `3`, while the other cells show `4d` or `2d`. It is the same when you type the current value in another way, such as `4 days` over `4d`. If you click somewhere else instead of pressing Enter, a changed duration is shown correctly.

## Where

`Field` in `src/components/Field.tsx`. It takes over a new value from outside only when the cell is not in use. After Enter, the new value arrives while the cell still has the focus. And when the value did not change (`4 days` is `4d`), nothing new arrives at all.

## What a fix could look like

When the cell loses the focus (`onBlur`), show the saved `value` again after `commit()`. Please keep what the comments in this file describe: a change by someone else in a live session must not wipe what you are typing.

## How to check it

- Type `3` and press Enter: the cell shows `3d`. Type `4 days` over `4d` and press Tab: it shows `4d`.
- Type `abc`: there is a message, and the old value comes back. Escape still cancels.
- `npm run e2e -- editing` and `npm run e2e -- collab-cells` pass. Add a step for this to `e2e/editing.cjs`.
