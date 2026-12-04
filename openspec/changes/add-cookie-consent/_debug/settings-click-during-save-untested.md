# No test uses the settings button while a panel save is in flight

- Change: `add-cookie-consent`
- Called from: `code-review`
- First seen: 2026-12-04
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-07: nothing pins that focus returns to «Настройки cookie» when it is used while the panel's save still runs
(cookie-consent FR-2, a panel reached through the button).

## Reproduce

In `CookieConsentPanel.save`, read `wasReachedFromSettings(panel)` before `await submitConsent(choice)` and run
`npx vitest run src/features/cookie-consent`: every test passes (twice in a row).

## Attempt 1 — 2026-12-04

- Isolated to: `CookieSettingsButton.test.tsx`, where every settings click comes before the answer
- Hypothesis: no test holds a save open and uses the settings button meanwhile.
- Expected effect: with the early read exactly the new case fails; with the read after the save all pass.
- What actually happened: with the early read 1 failed (the new case) and 54 passed; restored, all 55 passed.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression (cookie-consent FR-2 already states it; the new test pins it, the spec is unchanged)
