---
title: Charts: tell screen readers the dates and people, not only the task name
labels: good first issue, enhancement, accessibility
---

## What happens

Bars in the Gantt chart and boxes in the Network Diagram can be reached with the Tab key, but a screen reader only says the number and name, such as "2. Kick-off meeting". What the chart is there to show is missing: the dates and the people in the Gantt chart, and the numbers in the Network Diagram.

## Where

`src/core/charts.js` (plain JavaScript). Search for `aria-label`:

- `gbar` is a bar in the Gantt chart. Just above it, `tip` already puts the dates, duration, slack and progress together for the tooltip.
- `nnode` is a box in the Network Diagram.
- `wnode` is a box in the WBS chart. Its name already says everything the box shows, so it can stay as it is.

## What a fix could look like

- **Gantt chart:** use the first line of the tooltip as the name, and add the people: "2. Kick-off meeting, 5 Jan 26 to 5 Jan 26, 1d, 100% complete, A. Perera". Say "critical" when the bar is drawn as critical, because the colour is the only sign of it now.
- **Network Diagram:** add the numbers in words, such as "early start 0, early finish 1, slack 0 days".
- Build the text once and use it for both the tooltip and the name, so that they can't become different.
- Keep `esc()` around every text that comes from the plan. It stops a task name from adding code to the page.

## How to check it

- Add unit tests in `src/core/`: the name of a bar has its dates and people, and a task called `<b>"x"</b>` is still escaped. `charts-escaping.test.ts` shows how.
- In the browser's developer tools, choose a bar and read its name in the **Accessibility** tab. If you use a screen reader, please try it and tell us how it sounds.
- `npm test` and `npm run e2e` pass.
- Remove this problem from "Known problems" in `.github/ACCESSIBILITY.md`.
