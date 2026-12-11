# A hover test claims NFR-3 while it verifies NFR-2

- Change: `ui-polish-and-theme-switcher`
- Called from: `code-review`
- First seen: 2026-12-11
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-06 (CONFIRMED): the transform-only test in `directory-hover.styles.test.ts` is marked
`implements NFR-3`, which is prerendering.

## Reproduce

Read the marker above "changes nothing but the transform, so no neighbour moves".

## Attempt 1 — 2026-12-11

- Isolated to: the copy of the title test made by a text substitution (`FR-2` to `FR-3` also turned `NFR-2` into `NFR-3`)
- Hypothesis: the substitution matched inside `NFR-2`.
- Expected effect: the marker reads `NFR-2`, like its twin.
- What actually happened: it reads `NFR-2`; the tests pass.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: skipped, because a test marker is not product behaviour
