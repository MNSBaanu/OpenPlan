---
title: Resource Sheet: say whose details and delete buttons these are
labels: good first issue, accessibility
---

## What happens

Every row in the Resource Sheet ends with two buttons, one for the details and one to delete the resource. For a screen reader they all have the same name: "Resource details, Delete resource, Resource details, Delete resource…". People who hear the page instead of seeing it cannot tell which person they are about to delete.

## Where

`ResourcesView` in `src/views/Sheets.tsx`: the two buttons with `aria-label="Resource details"` and `aria-label="Delete resource"`.

## What a fix could look like

Put the name in the label, for example "Details of A. Perera" and "Delete A. Perera". Use "Resource 3" when there is no name yet: the other fields in the row already use `label` for this.

Some browser tests may look for the old names. Search for them in the folder `e2e/` and change them too.

## How to check it

- In your browser's developer tools, open the Accessibility pane and look at the two buttons of a few rows.
- Add a resource without a name and look at its buttons.
- `npm run e2e -- resource` and `npm run e2e -- views` pass.
