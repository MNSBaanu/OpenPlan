---
title: Report tab: "Upcoming Tasks" is missing from the menu, and "In Progress" opens the late tasks report
labels: good first issue, bug
---

## What happens

Two things in the **Report** tab of the toolbar do not match the list of reports:

- **More Reports** does not offer **Upcoming tasks**. You can only reach it from the list at the side of the Reports view.
- The **In Progress** button opens the report called **Late & slipping tasks**. That report lists tasks with a problem, not every task in progress.

## Where

- `ReportTab` in `src/components/Ribbon.tsx`: the `more` list, and the button with the id `late`.
- The reports and their names are in `REPORTS` in `src/views/ReportsView.tsx`.

## What a fix could look like

- Add `['upcoming', 'Upcoming Tasks']` to the `more` list.
- Rename the **In Progress** button to **Late Tasks**, on two lines like the buttons beside it.

## How to check it

Open the **Report** tab. **More Reports › Upcoming Tasks** opens that report, and **Late Tasks** opens **Late & slipping tasks**.
