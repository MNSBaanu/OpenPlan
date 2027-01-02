---
title: Add a unit test for undo after deleting several tasks
labels: good first issue
---

Undo should bring back every task removed in one delete action, with their links. Add a unit test that deletes two linked tasks, calls undo, and checks that both tasks and their links are back. Run `npm test`.
