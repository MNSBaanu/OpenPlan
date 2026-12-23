---
title: Import: the same person can be added twice
labels: good first issue, bug
---

## What happens

When you import tasks from Excel or CSV, the names in the Resources column become people. Two small differences in the table cause wrong results:

- `Sam` in one row and `sam` in another become two people.
- `Ann, Ann` in one cell assigns Ann twice to the same task, each time for 100%, so she is overallocated.

## Where

`projectFromTable` in `src/lib/io/importTable.ts`: `resByName` finds people by their exact name.

## What a fix could look like

- Look people up by their name in lower case, and keep the spelling of the first one for the plan.
- When a person is already assigned to the task, don't add them again.

## How to check it

- Import this table (**File** › **Open** › **Import from Excel or CSV**). It should give two people, Sam and Ann, and Ann should be on Test once, for 100%:

  ```
  Task Name,Duration,Resources
  Design,5,Sam
  Build,3,sam
  Test,2,"Ann, Ann"
  ```

- Add unit tests for both cases. The existing import tests are in `src/lib/features.test.ts`.
