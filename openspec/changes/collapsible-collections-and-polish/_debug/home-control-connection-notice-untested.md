# No test notices that the home control loses its connection notice

- Change: `collapsible-collections-and-polish`
- Called from: `code-review`
- First seen: 2027-01-02
- Limit in force: `maxFixAttempts: 2`

## Failure

Code-review finding CR-07 on group 5: `AddToHomeButton` shows the connection notice only together with the button, and only the hidden side of that condition is tested. Without the notice an offline admin would see a disabled button and no reason for it.

## Reproduce

In `AddToHomeButton.tsx` delete the line that renders `ConnectionNotice` and run `npx vitest run src/features/admin/tests/components/AddToHomeButton`, then `npx vitest run src/features/admin src/app`. Every test passes in both runs.

## Attempt 1 — 2027-01-02

- Isolated to: the offline test of `AddToHomeButton.test.tsx`. It checks that the button is disabled and that nothing is sent, and never looks for the notice.
- Hypothesis: the notice was there before group 5 and had no test then either; the new condition made the gap easier to hit.
- Expected effect: with the offline text asserted in that test, the deleted line fails exactly that test, and the right code passes.
- What actually happened: with the line deleted exactly that test fails (1 failed, 2403 passed); with the right code all 2404 pass.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2.
- Spec case: 3 no criterion covered. The notice on these two pages is named only in this change's `ui-plan.md`; no scenario of `home-curation` says it. The code was right, so nothing in the app changed.
- Criterion touched: none yet. A scenario "Offline" under "Choose from the page (FR-8)" goes into the small spec PR of this change that is already planned for NFR-3 (`PROGRESS.md`, Next steps).
