# The bot-list drift test passes when Next shortens its default list

- Change: `web-vitals-and-search-visibility`
- Called from: `code-review`
- First seen: 2026-12-12
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-08: the test compared the app's pattern with the installed default list by `startsWith`, so entries Next
removed from the end of its list went unnoticed.

## Reproduce

`node -e` over `next/dist/shared/lib/router/utils/html-bots`: drop `|googleweblight` from the installed list and
check `copy.startsWith(shortened + "|")`. It prints `true`, twice in a row.

## Attempt 1 — 2026-12-12

- Isolated to: `src/shared/config/tests/html-limited-bots.test.ts`, the drift assertion
- Hypothesis: a prefix comparison cannot see a shorter right-hand side
- Expected effect: comparing the copied list with the installed one for equality fails on a copy that differs by
  one removed entry, and passes on the current list
- What actually happened: with an extra entry put at the end of the copy (the same drift as a removal in
  Next), the test failed; with the copy restored, all 25 tests of the file passed
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression (FR-2 already requires the full default pattern); the test now pins it
