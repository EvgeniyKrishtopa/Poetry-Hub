# Nothing fails when a shared fluid size is written in a component

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-05
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-06: layout-consistency NFR-2 "Token source" is covered only for the values in `globals.css`.

## Reproduce

Write a `clamp()` ramp in `SectionHeading.module.css` instead of the token and run the style tests: all green.

## Attempt 1 — 2026-12-05

- Isolated to: `src/app/tests/globals.styles.test.ts`, which reads only `globals.css`.
- Hypothesis: no test reads the component sources.
- Expected effect: a source scan fails on that stylesheet and passes on the real sources.
- What actually happened: failed naming `SectionHeading.module.css`, passed once restored.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression (layout-consistency NFR-2, now pinned); page containers are checked with task 4.1
