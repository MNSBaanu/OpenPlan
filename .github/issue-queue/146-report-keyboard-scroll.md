---
title: Reports: make a long report scroll with the keyboard in every browser
labels: good first issue, bug, accessibility
---

## What happens

A long report, such as the Project overview, scrolls inside its own area. That area has no buttons or links, so in some browsers the Tab key skips it, and people who don't use a mouse can't read the rest of the report. Chrome lets you Tab to such an area by itself, but not every browser does.

## Where

`src/views/ReportsView.tsx`: the `<article className="paper">` with the id `report`.

## What a fix could look like

- Give the article `tabIndex={0}`, and an `aria-label` with the title of the report, so that a screen reader says what it is.
- Only the single report needs this. **Print all reports** shows the reports in another way, so leave those as they are.
- Show a clear focus outline, in light and dark mode. It must not appear in print.

## How to check it

1. Open **Reports** with the sample plan, in a window that is not very high.
2. Press Tab until the report has the outline. The arrow keys, Page Down and End scroll it.
3. Try it in Safari or Firefox too, if you can, and say in your pull request which browsers you used.
4. Print the report: there is no outline.
5. `npm run e2e -- views` passes.
6. Remove this problem from "Known problems" in `.github/ACCESSIBILITY.md`.
