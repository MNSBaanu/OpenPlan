---
title: Gantt table: give the expand and collapse buttons a useful name
labels: good first issue, accessibility
---

## What happens

The small arrow before a summary task shows or hides its subtasks. A screen reader calls every one of them "Expand or collapse": it does not say which task it belongs to, or whether it is open now. When the tasks are grouped (**View** › **Group**), the arrows before the groups have no name at all.

## Where

`src/views/GanttView.tsx`: the two buttons with the class `caret`, one in `Cell` and one in the group row of `Grid`.

## What a fix could look like

- Add `aria-expanded`, which is `true` when the subtasks are shown.
- Name the button after the task or group, for example `aria-label={'Subtasks of ' + t.name}`. The name should not change when it opens or closes, because `aria-expanded` already says that.

## How to check it

- In your browser's developer tools, open the Accessibility pane and look at an arrow, open and closed.
- Group the tasks, and look at the arrows of the groups too.
- If you can, try it with a screen reader (NVDA, VoiceOver or Orca), and say in your pull request which one.
