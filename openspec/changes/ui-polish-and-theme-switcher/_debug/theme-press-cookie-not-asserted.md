# A cookie written by a theme press would pass the tests

- Change: `ui-polish-and-theme-switcher`
- Called from: `code-review`
- First seen: 2026-12-12
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-08: no test proves that a press writes no cookie (FR-9).

## Reproduce

Add `document.cookie = "probe=1";` to `toggleTheme`; the test that presses the toggle still passes. Another test
turned red only because the cookie leaked into it from earlier presses, so it depended on test order.

## Attempt 1 — 2026-12-12

- Isolated to: `src/features/theme/tests/components/ThemeToggle.test.tsx`
- Hypothesis: the only cookie assertion sits in a test that never presses.
- Expected effect: an assertion after a press turns the pressing test red with the probe in place.
- What actually happened: red with the probe, green without it.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: skipped, because the behaviour was already right; only the test was missing
