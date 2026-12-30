---
title: Microsoft Project XML: fixed costs and costs per use may be 100 times off
labels: help wanted, bug
---

## What happens

Microsoft Project seems to write some amounts in its XML files in hundredths: a cost of 250 is written as `25000`. OpenPlan reads and writes **fixed cost** and **cost per use** without this step. So a fixed cost of 250 from Microsoft Project would become 25,000 here, and a file from OpenPlan would show 2.50 there.

This comes from reading the source of [MPXJ](https://www.mpxj.org/), a library that reads these files. It has not been checked with Microsoft Project itself, so **please check it first** with a real file, and write in the pull request what you found.

This one is a little bigger than our "good first issue" tasks.

## Where

- `src/lib/io/importMsp.ts`: `FixedCost` and `CostPerUse`
- `src/lib/io/exportMsp.ts`: the same two

`StandardRate` (the hourly rate) looks right already: MPXJ reads it as a normal amount.

## What a fix could look like

Divide by 100 when reading, and multiply by 100 when writing. Do both in the same pull request, so a plan that is exported and opened again keeps its costs.

Files that older versions of OpenPlan exported have the amounts without this step. Please say in the pull request what happens with them. Nothing in the file says that OpenPlan made it, so they can't be told apart today.

## How to check it

- A small file saved by Microsoft Project, with a fixed cost and a cost per use, opens with the right amounts. Please add its numbers to a test, without any private data.
- Exporting a plan and opening it again keeps all costs.
- Add unit tests to `src/lib/io/importMsp.test.ts` and `src/lib/io/exportMsp.test.ts`. `npm test` and `npm run e2e -- msproject` pass.
