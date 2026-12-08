# A heading hidden while the fonts load is untested

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-08
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-07: the `isCancelled` check after `await document.fonts.ready` is never exercised.

## Reproduce

Remove `isCancelled ||` in `use-weight-wave.ts` and run `SectionHeading.test.tsx`: 14 of 14 pass.

## Attempt 1 — 2026-12-08

- Isolated to: no test hides the heading between the intersection and the fonts arriving.
- Hypothesis: the existing tests either keep the heading visible or hide it before any intersection.
- Expected effect: with the check removed, a new test fails; with it restored, it passes.
- What actually happened: with the check removed the new test fails; restored, 16 of 16 pass.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 (the FR-11 criterion already states the behaviour; the spec is unchanged)
