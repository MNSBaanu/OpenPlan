---
title: Resource Sheet: a new person can report to a material
labels: good first issue, bug
---

## What happens

A new resource automatically reports to the first one in the list. When the first one is a material or a cost, such as "Paint", the new person reports to paint. The **Reports to** field looks empty, so nobody notices, but it is saved in the plan and in the file.

The same happens when you change the **Kind** of a person from Work to Material: everybody who reported to them still does.

## Where

- `addResource` in `src/lib/taskOps.ts` uses `p.resources[0]`.
- `setKind` in `ResourcesView` in `src/views/Sheets.tsx` changes the kind, but not the people who report to that resource.

## What a fix could look like

- `addResource`: use the first resource with the kind `Work`. When there is none, the new one reports to nobody.
- `setKind`: when a resource is no longer `Work`, clear `reportsTo` for the people who report to it, and its own.

## How to check it

- In an empty project, add a resource, call it Paint and change its kind to Material. Add a second one: it reports to nobody.
- In the sample project, a new person still reports to the first person.
- Add a unit test for `addResource` to `src/lib/taskOps.test.ts`.
