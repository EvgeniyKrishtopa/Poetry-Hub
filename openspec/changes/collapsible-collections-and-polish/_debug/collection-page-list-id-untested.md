# No test notices a wrong collection id passed from the collection page to its list

- Change: `collapsible-collections-and-polish`
- Called from: `code-review`
- First seen: 2027-01-02
- Limit in force: `maxFixAttempts: 2`

## Failure

Code-review finding CR-08 on group 4: `CollectionContent` could hand `renderPoems` the id of another collection and every test would pass. The list uses the id it gets consistently, so nothing looks wrong on the page, but the database would refuse every move made there.

## Reproduce

In `CollectionContent.tsx` replace `renderPoems({ id, title, poems })` with `renderPoems({ id: "40000000-0000-4000-8000-0000000000ff", title, poems })` and run `npx vitest run src/features/collection-management src/features/work-ordering src/app`. Twice in a row: 106 files and 2129 tests pass.

## Attempt 1 — 2027-01-02

- Isolated to: `CollectionContent.ordering.test.tsx`. It is the one test that puts the real list on the page, and it never looks at what a move sends. The stub list of `CollectionContent.test.tsx` reads only the poems.
- Hypothesis: the page and the list are each tested with an id of their own choice; the hand-over between them is not tested.
- Expected effect: with the arguments of `movePoemAction` asserted in the test that moves a poem on the whole page, the changed id above fails exactly that test, and the right id passes.
- What actually happened: with the changed id exactly that test fails (1 failed, 2128 passed); with the right id all pass.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2. The test moved right after that to `src/app/tests/collection-page.test.tsx` (finding DR-07), where the move has a test of its own.
- Spec case: 1 regression. FR-6 already says that a move on this page is stored in the collection; the code did so, and now a test holds it.
