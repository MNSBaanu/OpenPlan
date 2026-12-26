---
title: Zoom buttons: switch off − and + at the end of the scale
labels: good first issue, enhancement
---

## What happens

The status bar has a − and a + button for the timescale of the Gantt chart, with four steps from days to quarters. At the last step the button still looks as if it works, but nothing happens when you press it.

## Where

`StatusBar` in `src/components/Chrome.tsx`. `zi` is the number of the current step, and `ZOOMS` is the list of steps.

## What a fix could look like

- Add `disabled` to − at the first step and to + at the last one.
- A disabled button should look disabled, in the light and the dark theme. The styles are at `.z-btn` in `src/styles.css`.
- After **Fit the whole project in the chart**, the buttons must still be right. That can choose a step by itself.

## How to check it

- Press − until the end: the button is switched off, and + still works. Then try the other direction.
- Move the slider, and choose a timescale in the **View** tab: the buttons follow.
- Add a screenshot to your pull request.
