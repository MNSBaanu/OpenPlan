---
title: Light mode: some small text is too pale
labels: good first issue, bug, accessibility
---

## What happens

In light mode, two small texts have less contrast than the 4.5:1 that WCAG AA asks for:

| Text | Contrast now |
|---|---|
| The green **OK** labels in the Resource Sheet | 4.27 |
| The dates of the yellow phases in the timeline above the Gantt chart | 3.97 |

Dark mode is fine.

## Where

`src/styles.css`:

- `.chip.good` uses the colours `--good` and `--good-soft`, which are set at the top for light and for dark mode.
- `.tl-seg small` has `opacity: 0.75`, which makes the dates paler than the name next to them.

## What a fix could look like

- Make the light mode `--good` a little darker. `#297247`, for example, has a contrast of 4.96 on the label. The colour is also used in other places, so look at those too.
- Raise the opacity of the dates until all three timeline colours reach 4.5:1, or remove it.

## How to check it

- Use a contrast checker, such as the one in your browser's developer tools (inspect the text and click its colour).
- Open the sample plan in light mode, and look at the Gantt Chart and the Resource Sheet. Then check that dark mode still looks right.
- Remove this problem from "Known problems" in `.github/ACCESSIBILITY.md`.
- Add a screenshot from before and after to your pull request.
