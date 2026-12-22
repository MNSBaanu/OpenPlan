---
title: Write a short guide: how to export and share a plan (docs/export.md)
labels: good first issue, documentation
---

## What to do

OpenPlan can save, export, print and share a plan in many ways, and it is not always clear which one to use. Write `docs/export.md`, in plain English with short sentences. Start with a table: "I want to…" on the left, and what to choose on the right. Then add a short part on each one:

- **Project file** (`.openplan`): the only one that keeps everything and can be opened again.
- **Excel** and **CSV**: the task table.
- **Microsoft Project XML**: for Microsoft Project and ProjectLibre.
- **Calendar file** (`.ics`): milestones and deadlines.
- **Picture** (PNG and SVG): which views can be exported, and why the button is sometimes grey.
- **Print** and PDF.
- **Share a copy as a link**: the other person gets their own copy, and nothing is uploaded.

Say for each one what is **not** included.

## Where

- The names and short descriptions are on the Export, Save and Print pages in `Backstage`, in `src/components/Chrome.tsx`.
- `runAction` in `src/lib/actions.ts` shows what each button does.
- `docs/import-tasks.md` is a good example of the style, and `docs/live-sessions.md` covers working together live, so just link to it.

Link the new guide from the **More** list in the README.

## How to check it

Try every export with the sample plan and compare the file with what the guide says.
