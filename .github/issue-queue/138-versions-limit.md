---
title: Versions: say that the oldest one is removed after 30
labels: good first issue, enhancement
---

## What happens

**File › Versions** keeps 30 versions. When you save number 31, the oldest one is deleted without a word. Nobody is told about the limit, so someone can lose a version they wanted to keep.

## Where

- `MAX` and `saveVersion` in `src/lib/versions.ts`
- `VersionsPage` in `src/components/Chrome.tsx`

## What a fix could look like

- Export `MAX`, and add a sentence to the text at the top of the page: up to 30 versions are kept, and the oldest one is removed after that.
- When the list is full, ask before saving: "You have 30 versions. Saving this one removes the oldest, "Before sprint 1"." The button says **Save version**. `ask`, already used on this page, does this.

## How to check it

Add a unit test to `src/lib/versions.test.ts`: after saving 31 versions there are 30, and the first one is the one that is gone. Then save 30 versions in the app (or set `MAX` to 3 for a moment) and try one more: **Cancel** keeps the list as it is.
