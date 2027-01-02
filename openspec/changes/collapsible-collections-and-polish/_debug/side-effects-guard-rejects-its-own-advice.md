# The guard of `sideEffects` fails when its own advice is followed

- Change: `collapsible-collections-and-polish`
- Called from: `code-review` (CR-01, CONFIRMED)
- First seen: 2027-01-02
- Limit in force: `maxFixAttempts: 2`

## Failure

`src/tests/bundle-side-effects.test.ts` says "add these files to sideEffects in package.json" when production code
imports a file only for its side effects, and ADR 0038 says the same. Whoever does it gets two red tests instead of one.

## Reproduce

Add `src/probe-polyfill.ts`, import it with `import "./probe-polyfill"` in `src/instrumentation.ts`, add
`"./src/probe-polyfill.ts"` to `sideEffects` and run `npx vitest run src/tests/bundle-side-effects.test.ts`: both tests
fail. Twice in a row.

## Attempt 1 — 2027-01-02

- Isolated to: the test file. The first test demands exactly `["*.css"]`; the second never reads the list.
- Hypothesis: the test was written for the list as it is today, not for the rule behind it.
- Expected effect: with the imports compared with the list itself, the listed file passes, an unlisted one fails the
  second test alone, and a list without `*.css` or with a file that is gone fails the first.
- What actually happened: with the file listed both tests pass; unlisted, the second fails alone; with a listed file that
  does not exist, the first fails alone. On a production build a listed file ran in the browser and an unlisted one did
  not, so the advice itself is right.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression: NFR-2 already states which pages load the library; the guard is a test of it, and only the
  test was wrong. The spec is not touched.
