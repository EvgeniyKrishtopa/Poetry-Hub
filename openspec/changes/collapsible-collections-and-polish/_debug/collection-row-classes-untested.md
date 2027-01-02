# Nothing ties the collection row's markup to the styles its tests check

- Change: `collapsible-collections-and-polish`
- Called from: `code-review` (CR-08, CONFIRMED)
- First seen: 2027-01-02
- Limit in force: `maxFixAttempts: 2`
- Seen before at:
  `openspec/changes/archive/2026-12-08-responsive-header-and-layout-polish/_debug/layout-stylesheet-wiring-not-tested.md`

## Failure

`PublicCollectionsSection.styles.test.ts` reads only the CSS file, and the component tests check only the classes
`list`, `collection` and `count`. Without `row`, `title`, `poems`, `toggle` or `arrow` in the markup the arrow does not
turn or the count does not stand beside the title, and every test still passes.

## Reproduce

Remove one of the five classes from `PublicCollectionsSection.tsx` and run
`npx vitest run src/features/collections/tests/components`. Each of the five removals, one at a time, left the tests
green.

## Attempt 1 — 2027-01-02

- Isolated to: `src/features/collections/tests/components/PublicCollectionsSection.test.tsx`; the component is correct.
- Hypothesis: the style test and the component test each check one side, and no assertion names the class that joins
  them.
- Expected effect: with one assertion per class, each of the five removals turns the component tests red, and the
  unchanged component stays green.
- What actually happened: the unchanged component passed (35 tests), and each of the five removals failed.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression: FR-2 and FR-3 already state the behaviour, and the site never broke it; only the test that
  pins it was missing. The spec is not touched.
