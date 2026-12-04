# UI Plan

Value source: Claude Design, links in `proposal.md` `## Mockups`. Existing tokens only; no shadow.

| Screen | States | Components | Value source |
| --- | --- | --- | --- |
| Consent panel | idle; request running (both buttons disabled, panel `aria-busy`, height unchanged); error (danger `Alert` right above the buttons); answered (absent); keyboard focus on the panel, link, buttons; end of page (rests below the footer). No `loading` placeholder, no `offline` pre-state | `Button` (`primary` `md`, both), `Alert` (`danger`); new: `CookieConsentPanel`, because no shared primitive is a non-modal bottom panel | Claude Design: CookiePanel, CookiePanel2, CookiePanel3 |
| Site footer, «Настройки cookie» | idle (as the footer links); focus; request running (disabled at 50%, `aria-busy`); error (danger `Alert` under the links) | `Alert` (`danger`); new: `CookieSettingsButton`, because it owns the reset and focus behaviour | Claude Design: CookieFooter |

## Values

- Panel: `surface` fill, 1px `border` top line, no radius, no close button. Inner column: 896px, `px-6 py-4`.
- From 600px: text block left (flexible, 8px gaps), actions right in a column of 21.25em of the button type (340px at full size), bottom-aligned, 24px apart;
  the two buttons in a row, 12px apart; the error above them, 8px gap.
- Fluid type (owner, 2026-12-04; replaces the mockup's fixed sizes below): linear with the viewport from 320px to
  900px, heading 14 to 16px, text and link 13 to 14px, buttons 13 to 16px; the buttons' padding (0.5em 1em), their
  gap and their column are in em, so they shrink with the type. A button label never wraps. The sizes in the next
  lines are the full-size ones.
- The row layout's breakpoint is 37.5em (600px at the default text size), so larger browser text keeps the buttons
  under the text (defect fix, 2026-12-04). "600px" below means this breakpoint.
- Below 600px: one column, 12px gap; buttons stacked full width, 8px apart.
- Heading 16/24 semibold; text 14/20; privacy link 14/20 `accent`, underline on hover.
- Buttons: 8x16 padding, 16/24 text.
- Focus: 2px `accent` outline; offset -2px on the panel itself, 2px on buttons and the footer button.
- Footer navigation below 600px: one item per line, left-aligned, 8px apart; from 600px a wrapping row as today.
- Footer error: under the links, right-aligned and at most 380px from 600px; full width and left-aligned below.

## Criteria coverage

- Consent panel: cookie-consent FR-1, FR-2, FR-3, FR-4 (reappearing and focus), FR-5 (save).
- Footer: cookie-consent FR-4, FR-5 (reset), FR-2 (focus return), site-footer FR-3.
- NFR-1, NFR-2, NFR-3 have no screen of their own.

No gaps.
