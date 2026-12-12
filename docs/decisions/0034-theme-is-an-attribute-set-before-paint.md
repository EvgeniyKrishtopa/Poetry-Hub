# 0034. The colour theme is an attribute on `<html>`, set before paint

## Status

Accepted (2026-12-12)

## Context

The reader switches between a light and a dark theme from the header, and until they do the site follows the
device (`ui-polish-and-theme-switcher`, FR-8, FR-9). Public pages are prerendered and have to stay so (NFR-3), and
a reload with a stored dark choice must not flash light.

## Decision

1. Each colour token that differs between the themes is declared once as `light-dark(<light>, <dark>)`. `color-scheme` picks the side:
   `light dark` by default, narrowed by `data-theme="light"` or `"dark"` on `<html>`.
2. The choice is the plain word `light` or `dark` in `localStorage`. An inline script in `<head>` applies it before
   the first paint; any other value, or storage that throws, leaves the page following the device.
3. There is no theme store. The theme in effect is the attribute, else the device, read when needed and watched
   with `useSyncExternalStore`, whose server snapshot is `null`.
4. Nothing is stored before the first press, and there is no way back to following the device from the page.

## Consequences

**Positive**

- Pages stay prerendered: the server never knows the theme, and needs no cookie.
- One declaration per colour, and no copy of the theme that can go stale.
- No new dependency.

**Negative**

- A future `script-src` has to allow the inline script by its hash (`docs/security-post-deploy.md`, item 4).
- The head script repeats the light-or-dark check as a string, and `applyStoredTheme` is its TypeScript twin for the
  crash screen.
- The choice belongs to a browser, not an account, and other open tabs follow only on reload.

## Alternatives Considered

- A cookie read on the server — rejected: the root layout becomes request-bound, against NFR-3.
- `next-themes` — rejected: a dependency for about 30 lines.
- A Zustand store, with or without `persist` — rejected: derived state; `persist` also wraps the value in JSON that
  the head script would have to parse.
- The dark tokens repeated under a media query and under `[data-theme="dark"]` — rejected: two copies of every dark
  value.
