# «Удалить иллюстрацию» wraps onto its own line indented

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-08
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-01 CONFIRMED: in the poem edit form's illustration row the borderless remove button is not stacked, so on a
narrow screen it wraps and its text starts 16 px inside the column (layout-consistency FR-6).

## Reproduce

Edit a poem, choose any image file without saving, at 320 and 390 px. Measured twice: the button is wrapped, its
text 16 px right of the wordmark's left edge.

## Attempt 1 — 2026-12-08

- Isolated to: `IllustrationField.tsx`, the `preview-first` row. The page check never saw it: its poem had no
  illustration, so the button was not rendered.
- Hypothesis: the row has neither `STACKED_ROW_CLASS` nor `edge="stacked"` on the button.
- Expected effect: at 320 and 390 px the button stands under the picker with its text on the column's edge; at
  896 px the two share a row as before.
- What actually happened: at 320 and 390 px the button stands under the picker, its text on the edge (inset 0);
  at 640 px the row is also a column; at 896 px one row as before.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression (FR-6; the spec's list of rows now names this one)
