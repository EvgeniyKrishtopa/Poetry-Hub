# No end-to-end test for the consent panel's "Page stays usable" scenario

- Change: `add-cookie-consent`
- Called from: `code-review`
- First seen: 2026-12-04
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-06 / CR-13 (CONFIRMED): the test plan asks for an end-to-end test that follows the panel's privacy link, sees the
panel kept, and scrolls the page end and footer fully above it. No recorded scenario did that.

## Reproduce

A search of `tests/web-qa-scenarios/` for the panel's privacy link found only an `href` assertion, twice in a row.

## Attempt 1 — 2026-12-04

- Isolated to: `tests/web-qa-scenarios/cookie-consent-first-visit.spec.ts`
- Hypothesis: the recorded scenarios were chosen per user flow and this test-plan row fell between them.
- Expected effect: a new scenario follows the link, ends on `/privacy` with the panel shown, and at the end of the
  page finds `main` and the footer ending at or above the panel's top; it passes three runs in a row.
- What actually happened: the scenario in `cookie-consent-first-visit.spec.ts` passed three runs in a row, within
  18 of 18 for the four cookie files. The review's PLAUSIBLE points were closed in the same fix: a bounded retry in
  the shared helper, a no-reload check on the reset, and two split lines.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression (the criterion existed; the new scenario now pins it)
