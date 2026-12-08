# The menu scenario's check of focus after Escape cannot fail

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-08
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-08: `header-menu-dismiss-and-guards.spec.ts` expects «Меню» to be focused after Escape, but the click that opened
the menu already left focus there.

## Reproduce

Remove `buttonRef.current?.focus()` from `closeAndFocusButton` in `HeaderMenu.tsx` and run
`npx playwright test header-menu-dismiss-and-guards --project=chromium --repeat-each=2`: it passes.

## Attempt 1 — 2026-12-08

- Isolated to: the scenario's first Escape step.
- Hypothesis: nothing moves focus off the button before Escape.
- Expected effect: with focus moved to a menu link first, the scenario fails on the broken code and passes on the
  real code.
- What actually happened: the new scenario failed on the broken code at the intended assertion and passed 3 of 3 on the real code.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2, in the scenario only.
- Spec case: skipped, because the defect was in the scenario, not in the application.
