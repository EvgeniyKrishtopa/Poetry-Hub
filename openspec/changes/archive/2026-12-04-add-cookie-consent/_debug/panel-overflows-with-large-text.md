# The consent panel overflows horizontally with a larger browser text size

- Change: `add-cookie-consent`
- Called from: `code-review`
- First seen: 2026-12-04
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-01: from 600px up, with the browser's default text size at 150-200%, the actions column no longer fits beside the
text, and the page scrolls horizontally with the buttons partly off screen.

## Reproduce

Chromium with the default text size set through CDP (`Page.setFontSizes`), `/about` on `next dev`, no stored answer.
The panel's own overflow, twice with the same figures: 24px text at 600px wide, 103px; 32px text at 600, 768 and
900px wide, 317px, 166px and 50px. 16px text: none.

## Attempt 1 — 2026-12-04

- Isolated to: the row layout's breakpoint in `CookieConsentPanel.module.css` and `CookieConsentPanel.tsx`
- Hypothesis: the breakpoint is in px while the column, its padding and gap grow with the reader's text size.
- Expected effect: with the breakpoint at 37.5em (600px at the default size) the panel overflows at none of the
  measured sizes and widths: 24px text turns into a row only from 900px, 32px only from 1200px; at 16px every figure
  stays the same.
- Result: spent. With the breakpoint written as `min-[37.5em]:` utility classes the overflow was gone, but at 16px
  the row layout was lost at every width, against the expected effect. The served stylesheet was not shown to hold
  those utilities; why was not established.

## Attempt 2 — 2026-12-04

- Isolated to: the same breakpoint, now in two places of two kinds (utility classes and the module)
- Hypothesis: with the whole row layout in the CSS module, under one `@media (min-width: 37.5em)`, the breakpoint
  applies as written.
- Expected effect: the same as in attempt 1.
- Result: matches. Panel overflow 0 at every measured size and width; 16px figures equal to the ones before the fix;
  24px turns into a row from 900px, 32px only at 1280px. The page itself is still wider than 320px with 24px and 32px
  text (343px and 458px) while the panel does not overflow, so that comes from outside the panel.

## Outcome

Fixed in 2 of 2 attempts.
Spec: case 3, no criterion covered it; added the scenario "Larger browser text (added by defect fix)" under cookie-consent FR-1.
