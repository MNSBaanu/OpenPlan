---
title: "Write a short guide: how live sessions work (docs/live-sessions.md)"
labels: documentation, help wanted
---

## What to do

Live sessions (editing one plan together) are a big feature, but there is no guide that explains them for users. Write `docs/live-sessions.md`, in plain English with short sentences, covering:

- How to start a session, share the link and join one.
- What is shared and what is not: the plan is end-to-end encrypted, and the key is in the part of the link after `#`, which is never sent to the server.
- What happens when someone goes offline and comes back.
- What "This live session has used up its storage" means, and what to do.
- How to leave a session, and that the plan stays on your computer.

The code is in `src/collab/` (start with `session.ts` and `crypto.ts`), and `collab-server/README.md` describes the relay. `docs/scheduling.md` is a good example of the style.

Link the new guide from the README.

## How to check it

Someone who has never used OpenPlan can follow the guide to start a session with a second browser window.
