# A press listener left behind on unmount would pass the tests

- Change: `ui-polish-and-theme-switcher`
- Called from: `code-review`
- First seen: 2026-12-12
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-08: removal of the press listener is not verified (task 7.1, unsubscribing on unmount).

## Reproduce

Delete `pressListeners.delete(onChange);` from `subscribeToTheme`; no test of the listener turns red.

## Attempt 1 — 2026-12-12

- Isolated to: `src/features/theme/tests/components/ThemeToggle.test.tsx`
- Hypothesis: the unmount test counts only the media-query listeners.
- Expected effect: a test that subscribes, stops and presses turns red with the line deleted.
- What actually happened: red with the line deleted, green with it.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: skipped, because the behaviour was already right; only the test was missing
