# Recorded home scenarios expect the old hero button

- Change: `ui-polish-and-theme-switcher`
- Called from: `code-review`
- First seen: 2026-12-11
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-01: home-sections and home-hero-centred look for «Стать автором» to /signup on the home page.

## Reproduce

Playwright on an own dev server: both specs fail (4 of 4 tests).

## Attempt 1 — 2026-12-11

- Isolated to: tests/web-qa-scenarios/home-sections.spec.ts and home-hero-centred.spec.ts
- Hypothesis: group 2 changed the second button by visitor and the specs were not updated (not replayed before push).
- Expected effect: with the new labels and addresses the 4 tests pass.
- What actually happened: The 4 tests of both specs pass on an own dev server (port 3100).
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: skipped, because only tests were wrong or incomplete; the production behaviour already met FR-1 and NFR-3.
