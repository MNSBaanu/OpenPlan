---
title: Keep a message on the screen while the mouse is over it
labels: good first issue, enhancement, accessibility
---

## What happens

Messages at the bottom of the screen disappear after a few seconds. Long ones stay longer, but someone who reads slowly can still lose a message halfway, and it can't be brought back.

## Where

- `Toast` in `src/components/Toast.tsx` starts the timer. `toastMs` in `src/lib/toast.ts` decides how long it is.
- `.toast` in `src/styles.css` has `pointer-events: none`, so the mouse goes straight through the message today.

## What a fix could look like

- Pause the timer while the mouse is over the message, and start it again when the mouse leaves.
- Only a visible message (`.toast.show`) should react to the mouse. An invisible one must not block clicks on what is behind it.
- A new message starts with its own full time.

## How to check it

1. Press **Task › Mark on Track** to get a message. Keep the mouse over it: it stays. Move the mouse away: it disappears.
2. When no message is shown, the area at the bottom right can be clicked as before.
3. `npm test` and `npm run e2e` pass.
