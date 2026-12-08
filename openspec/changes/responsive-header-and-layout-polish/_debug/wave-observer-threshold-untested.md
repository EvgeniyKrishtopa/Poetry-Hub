# The heading wave's observer threshold is untested

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-08
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-08: no test notices when the observer loses `{ threshold: WAVE_VISIBLE_SHARE }`.

## Reproduce

Delete the options argument in `use-weight-wave.ts` and run `SectionHeading.test.tsx`: 14 of 14 pass.

## Attempt 1 — 2026-12-08

- Isolated to: `FakeObserver` ignores the constructor options.
- Hypothesis: nothing reads the threshold, so no assertion can depend on it.
- Expected effect: with the options deleted, a new test fails; with them restored, it passes.
- What actually happened: with the options deleted the new test fails; restored, 16 of 16 pass.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 (the FR-11 criterion already states the behaviour; the spec is unchanged)
