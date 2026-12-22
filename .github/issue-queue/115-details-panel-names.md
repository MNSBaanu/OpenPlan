---
title: Give every field in the task details panel an accessible name
labels: good first issue, accessibility
---

## What happens

Some fields in the task details panel have no name that a screen reader can use, so someone who cannot see the screen hears only "combo box" or "edit text". The Resource Sheet had the same problem, fixed in #14.

## Where

`src/components/Drawer.tsx`:

- **Predecessors**: the task list has no name. The link type and lag only have a `title`.
- **Resources**: the units field of each assignment is only named after its unit, such as "%", and there is no name on the **+ Assign a resource…** list.
- **Split task**: the two number fields.
- The **Remove** buttons of predecessors and resources all have the same name, so you cannot tell which one you are on.

## What a fix could look like

Add an `aria-label` to each one, with its number or name in it. For example "Predecessor 1 task", "Predecessor 1 lag in days", "Units for Ana", "Split 1 starts after (days)" and "Remove predecessor 1". Nothing changes on the screen.

## How to check it

Open the details panel for a task with a predecessor, a person and a split. In the browser's developer tools, the **Accessibility** pane shows a clear name for each field. A browser test like "resource sheet: every field has an accessible name" in `e2e/editing.cjs` would be welcome.
