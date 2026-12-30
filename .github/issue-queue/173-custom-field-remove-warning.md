---
title: Project information: warn before a custom field with values is removed
labels: good first issue, enhancement
---

## What happens

Under **Custom task fields** in **Project** › **Project Information** you can remove a field with the × button. After **OK**, everything that was typed in this field is deleted from all tasks, and nothing says so. **Undo** brings it back, but only if you notice in time.

## Where

`SettingsDialog` in `src/components/Dialogs.tsx`. `st.p.tasks` has the tasks, and the values are in `t.custom` under the id of the field.

## What a fix could look like

When a field with values has been removed, show a line below the list, before the person presses **OK**. For example: "Owner has values in 12 tasks. They are deleted when you press OK."

- Fields without values don't need a line.
- Count only values that are not empty.
- Give the line `role="status"`, so screen readers read it.

## How to check it

- Add a field, press **OK**, fill it in for two tasks, open the dialog again and remove the field. The line says 2 tasks.
- **Cancel** keeps the field and its values.
- A new field that you remove again shows nothing.
- `npm run e2e -- views` passes.
