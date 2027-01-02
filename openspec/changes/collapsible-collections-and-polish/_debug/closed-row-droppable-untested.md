# No test notices a closed collection row that no longer takes a poem by mouse or touch

- Change: `collapsible-collections-and-polish`
- Called from: `code-review` (CR-07, CONFIRMED)
- First seen: 2027-01-02
- Limit in force: `maxFixAttempts: 2`

## Failure

`BoardCollectionItem` registers its whole `li` as a drop target while the collection is closed and holds poems. The
component tests move items with the keyboard, which never uses that target, and the collision and drag-hook tests build
their targets and events by hand. A broken registration leaves every test green.

## Reproduce

Change `BoardCollectionItem.tsx` in one of these ways and run
`npx vitest run src/features/work-ordering/tests/components`. Each one, alone, left all 95 tests green:

1. `disabled: false`: an open collection's row would take every pointer position over its own poems;
2. no `setClosedRowRef(item)`: a closed row would take nothing;
3. `disabled: !isOpen`: both at once.

## Attempt 1 — 2027-01-02

- Isolated to: the tests only; the component works in Chromium with mouse and touch.
- Hypothesis: no test looks at what the component registers in the library's own drag context.
- Expected effect: a test that renders the item in a real `DndContext` and reads its registered targets stays green on
  the unchanged component and turns red on each of the three changes.
- What actually happened: the new `BoardCollectionItem.test.tsx` passed on the unchanged component (3 tests), and each
  of the three changes failed it, as did a fourth, `disabled: isOpen`, which would take poems on an empty collection's
  row.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression: FR-4 already states the behaviour and the board never broke it; only the test that pins it
  was missing. The spec is not touched.
