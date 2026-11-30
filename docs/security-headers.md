# Security headers

`vercel.json` sets the security headers for the hosted app. The content security policy is intentionally stricter for scripts than for styles:

- Scripts are limited to files from the site plus one pinned hash for the small GoatCounter configuration in `index.html`. `unsafe-inline` and `unsafe-eval` are not allowed for scripts.
- Styles currently need `style-src 'unsafe-inline'`.

## Why `style-src 'unsafe-inline'` is still needed

Removing it is not feasible without a larger redesign of the interface. CSP treats every `style` attribute as inline style, and OpenPlan uses those attributes for values that only exist while rendering or dragging:

- Gantt and timeline positions, widths, row indentation, column widths and collaborator colours
- transient positions and cursors while menus, pull-to-refresh and drag operations run
- small dynamic values such as progress widths in board and budget bars

These values cannot be represented by a fixed set of CSS classes. Generating classes for every pixel, percentage, colour and transient drag state would keep the same inline-style power while adding a large amount of indirection.

The generated SVG charts also embed a `<style>` element. That style block is needed when a chart is exported as a standalone SVG or copied into print and image output. Nonces are not a practical replacement because Vercel serves this app as static files and cannot add a fresh nonce to both the HTML response and SVG markup generated later in the browser. Hashes cannot cover the dynamic style attributes because their contents change with the project data and pointer position.

A future redesign could separate static SVG rules from dynamic positioning, then use `style-src-elem` and `style-src-attr` to reduce the exposure further. Until then, keeping `unsafe-inline` only for styles is the correct compatibility trade-off; inline scripts remain blocked.
