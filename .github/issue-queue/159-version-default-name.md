---
title: Versions: two versions can get the same automatic name
labels: good first issue, bug
---

## What happens

When you save a version without typing a name, OpenPlan calls it "Version 1", "Version 2" and so on. After you delete one, the next version can get a name that is already in the list, and you cannot tell the two apart. With a full list of 30, every new version is called "Version 31".

## How to see it

1. Open **File** › **Versions** and press **Save version** three times, without a name.
2. Delete "Version 1".
3. Press **Save version** again: there are now two versions called "Version 3".

## Where

`VersionsPage` in `src/components/Chrome.tsx`: `'Version ' + (list.length + 1)`. The list itself is in `src/lib/versions.ts`.

## What a fix could look like

Look for the highest number among the names like "Version 12" in the list, and use the next one. A small function in `src/lib/versions.ts` is easy to test. Names that people typed themselves are not changed.

## How to check it

- The steps above give "Version 4".
- An empty list starts with "Version 1".
- Add unit tests to `src/lib/versions.test.ts`, also for a list with other names, such as "Before sprint 2".
