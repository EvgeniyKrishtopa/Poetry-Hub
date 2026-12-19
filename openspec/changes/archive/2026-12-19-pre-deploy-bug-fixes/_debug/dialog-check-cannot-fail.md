# The long-title scenario's dialog check cannot fail

- Change: `pre-deploy-bug-fixes`
- Called from: `code-review`
- First seen: 2026-12-19
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-08: `tests/web-qa-scenarios/long-poem-title-wraps.spec.ts` checks the page's sideways scroll while the delete
dialog is open. A modal dialog scrolls inside itself and never widens the document, so the check always passes.

## Reproduce

Remove `overflow-wrap: anywhere` from `body`, make the page checks soft, run the scenario. The check made with
the dialog open reports the same 764 px as the first one: that is the poem page behind the dialog, not the
dialog's own content. The list page's check passes even without the rule.

## Attempt 1 — 2026-12-19

- Isolated to: the third `expect.poll` of the scenario.
- Hypothesis: it measures `document.documentElement`, which a `showModal()` dialog's content does not widen.
- Expected effect: measuring the dialog's own `scrollWidth - clientWidth` fails without the rule and passes with it.
- What actually happened: without the rule the dialog measure reports 378 px of its own overflow; with it, three
  runs of three pass. A run that stops at the first check leaves no poem behind (the new `afterEach`).
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: skipped, because the defect was in the test only; the page behaviour matched FR-3 all along.
