# Accessibility

OpenPlan should be usable by everyone, including people who use a keyboard, a screen reader, zoom or high contrast. We aim for [WCAG 2.1](https://www.w3.org/TR/WCAG21/) level AA. We are not there yet, and this page says what is missing.

## What works

- Tasks can be added, edited, moved, linked and deleted with the keyboard. The [keyboard shortcuts](../README.md#keyboard-shortcuts) are in the README.
- Bars and boxes in the charts can be reached with the Tab key.
- You don't have to drag to change a task. You can type dates and durations in the table instead of dragging a bar, and cards on the Task Board have buttons that move them.
- There is a light and a dark mode.
- Animations are reduced when your device asks for less motion.

## Where we test

The browser tests run in Chromium. We also run an automatic check (axe) from time to time. The last one was in December 2026, on the landing page and the main views, in light and dark mode.

OpenPlan has not been tested in full with a screen reader, or by people who use one every day. If you do, your experience would help us a lot.

## Known problems

- Some small text has too little contrast in light mode: the green labels in the Resource Sheet, and the dates in the timeline above the Gantt chart.
- In the Gantt chart and the Network Diagram, a screen reader says only the number and name of a task, not its dates, people or numbers. The dates and people are also in the table next to the Gantt chart.
- A long report cannot be scrolled with the keyboard in every browser.
- In Resource Usage, the tasks behind a number are only shown when you point at it with a mouse ([#178](https://github.com/MNSBaanu/OpenPlan/issues/178)).
- When a dialog opens, Enter closes it instead of confirming ([#173](https://github.com/MNSBaanu/OpenPlan/issues/173)).

## Report a barrier

[Open an issue](https://github.com/MNSBaanu/OpenPlan/issues/new/choose) and tell us:

- what you wanted to do, and what stopped you
- your browser and device
- the assistive technology you use, if any

You don't need to know the technical reason. Fixes are welcome too: see the issues labelled [accessibility](https://github.com/MNSBaanu/OpenPlan/labels/accessibility).
