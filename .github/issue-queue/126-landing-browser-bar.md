---
title: Phone: the browser bar is dark above the light landing page
labels: good first issue, bug
---

## What happens

The landing page is always light, on purpose. But when the app theme is dark, the browser's own bar turns dark on the landing page too, so a dark strip sits above a light page. New visitors with a dark phone see this on their first visit.

## Where

`Root` in `src/main.tsx`. One effect sets both `data-theme` and the `theme-color` meta tag from the app theme. `inApp`, in the same function, says whether the app or the landing page is open.

## What a fix could look like

Use the light colour from `THEME_COLORS` for the meta tag whenever the landing page is open, and the theme's colour in the app. The effect then also depends on `inApp`. Leave `data-theme` as it is.

## How to check it

1. Switch the app to dark mode, then click the logo to go to the landing page.
2. In the developer tools, `<meta name="theme-color">` is `#faf8f3` on the landing page and `#171612` after you go back to the app.
3. A browser test for this next to "theme: dark toggle in app" in `e2e/views.cjs` would be welcome.
