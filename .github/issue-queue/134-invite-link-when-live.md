---
title: Live sessions: show the invite link only when the session is ready
labels: good first issue, bug
---

## What happens

After **Start a live session**, the invite link appears while the app is still connecting. Someone who opens the link in that moment finds an empty session and is told "This live session has ended, or the link is wrong", although nothing is wrong. On a slow connection this can take a few seconds.

## Where

- `LiveSection` in `src/components/Dialogs.tsx` shows the link and the button that copies it. `info.status` is `connecting`, `live` or `offline`.
- `ready` in `src/collab/session.ts` puts the plan into the session and then sets the status to `live`.

## What a fix could look like

While the status is `connecting`, show "Creating link…" in the box and disable the copy button, the same way `ShareDialog` does for the normal share link. Show the link when the status is `live`, and keep showing it when it is `offline`, because the session still exists then.

The browser tests `e2e/collab.cjs` and `e2e/collab-cells.cjs` read the link from the box. Check that they only read it once the session is live.

## How to check it

- Start a live session with a slow connection (Network tab in the developer tools). The link can't be copied before the session is live.
- `npm run e2e -- collab` passes.
