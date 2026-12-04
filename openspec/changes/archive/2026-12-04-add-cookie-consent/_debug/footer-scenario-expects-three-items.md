# The recorded footer scenario expects three navigation items

- Change: `add-cookie-consent`
- Called from: `code-review`
- First seen: 2026-12-04
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-01: `tests/web-qa-scenarios/site-footer-on-every-page.spec.ts` expects three items in the footer navigation with
the contact button last; the footer now holds four, «Настройки cookie» last.

## Reproduce

`npx playwright test tests/web-qa-scenarios/site-footer-on-every-page.spec.ts` against `next dev`: `Expected: 3,
Received: 4` (twice in a row).

## Attempt 1 — 2026-12-04

- Isolated to: the scenario's item count and its `items.last()` lookup
- Hypothesis: the scenario still describes the footer before this change.
- Expected effect: with four items expected, the contact button third and the settings button last, the same run
  passes on every listed page.
- What actually happened: 1 passed. `about-footer-links.spec.ts`, the other scenario using the footer, passes too.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: skipped, because the product behaves as site-footer FR-3 states; only the recorded scenario was stale
