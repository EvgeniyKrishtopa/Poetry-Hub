# The upright-poem test passes when the stanzas are italic

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-05
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-08: the test reads only the first unindented `.poem` rule. `font-style: italic` on `.poem p`, or on the `.poem`
rule inside `@media`, goes unnoticed.

## Reproduce

Add `font-style: italic` to `.poem p` in a copy of the stylesheet and evaluate the test's condition: `.poem` still
declares no font style (twice).

## Attempt 1 — 2026-12-05

- Isolated to: `src/shared/ui/tests/MarkdownText.styles.test.ts`, the single-rule lookup.
- Hypothesis: asserting on one rule cannot prove that no rule sets the stanzas italic.
- Expected effect: the test lists every selector that declares italic, nested rules included, so italic stanzas
  in either place fail it.
- What actually happened: italic on `.poem p` and on the `@media` `.poem` rule each fail the italic-list test; the real stylesheet passes.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: skipped, because the defect was in a test; the styles already met author-poems FR-7
