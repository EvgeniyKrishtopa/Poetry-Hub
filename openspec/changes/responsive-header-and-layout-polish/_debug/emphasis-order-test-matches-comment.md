# The rule-order test of the poem emphasis passes with the rules reversed

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-05
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-08: the order test in `MarkdownText.styles.test.ts` stays green when `.poem em` is declared after
`.epigraph em`, because `indexOf(".poem em")` also matches the CSS comment.

## Reproduce

Move the `.poem em` rule after `.epigraph em` in a copy of the stylesheet and evaluate the test's condition: it
is still `true` (twice).

## Attempt 1 — 2026-12-05

- Isolated to: `src/shared/ui/tests/MarkdownText.styles.test.ts`, the `indexOf` search.
- Hypothesis: a plain substring search reads comment text as a rule.
- Expected effect: positions come from rule starts only, so the reversed copy fails the test and the real
  stylesheet passes it.
- What actually happened: with the rules reversed the order test and the italic-list test fail; the real stylesheet passes.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: skipped, because the defect was in a test; the styles already met author-poems FR-7
