---
title: Start in dark mode when the device uses dark mode
labels: good first issue, enhancement
---

## What happens

OpenPlan always starts in the light theme, even on a phone or computer set to dark mode. The user has to find the button first.

## Where

`UI_DEFAULTS` in `src/store.ts` has `theme: 'light'`. A theme saved earlier in the browser is loaded over it by `loadUI`.

## What a fix could look like

- Choose the default from the device: dark when `matchMedia('(prefers-color-scheme: dark)').matches`, otherwise light.
- A theme that is already saved in the browser must still win.
- It only needs to be read when the page opens. Following a change while the app is open is not part of this issue.

## How to check it

1. In a private window, set the browser to dark mode (in Chrome: developer tools › **Rendering** › **Emulate CSS media feature prefers-color-scheme**) and open the app. It starts dark, and so does the landing page.
2. Switch to light with the button in the title bar and reload. It stays light.
3. Run `npm run e2e` to see that the browser tests still pass.
