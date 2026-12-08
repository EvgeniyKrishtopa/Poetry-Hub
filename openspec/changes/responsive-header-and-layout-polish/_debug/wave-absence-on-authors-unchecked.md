# No browser check that `/authors` has no wave

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-08
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-06: the test plan's "Other headings" row asks for a browser check of the hero and `/authors`; `/authors` has none.

## Reproduce

`grep authors tests/web-qa-scenarios/home-heading-wave.spec.ts` finds nothing.

## Attempt 1 — 2026-12-08

- Isolated to: `tests/web-qa-scenarios/home-heading-wave.spec.ts`.
- Hypothesis: the scenario was written for the home page only.
- Expected effect: the scenario opens `/authors`, finds its title and no split letters, and passes.
- What actually happened: the scenario file passes, 5 of 5, including the new /authors test.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 (the FR-11 criterion already states the behaviour; the spec is unchanged)
