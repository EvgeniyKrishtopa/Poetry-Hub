# The menu scenario would not notice a sign-out failure that closes with the menu

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-08
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-08: after Escape, `header-menu-dismiss-and-guards.spec.ts` checks the failure line while the panel is still
visible for its closing movement, and never checks that the failure left the menu open.

## Reproduce

Make `renderFailure` in `SignOutButton.tsx` always return the message in place (no portal into the error slot) and
run `npx playwright test header-menu-dismiss-and-guards --project=chromium --repeat-each=2`: it passes.

## Attempt 1 — 2026-12-08

- Isolated to: the scenario's last four lines.
- Hypothesis: `aria-expanded` flips at once, but the panel stays visible for about 0.8 s.
- Expected effect: asserting the menu is open after the failure, then waiting for «Выйти» to be hidden before
  checking the line, makes the scenario fail on the broken code and pass on the real code.
- What actually happened: the new scenario failed on the broken code at the intended assertion and passed 3 of 3 on the real code.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2, in the scenario only.
- Spec case: skipped, because the defect was in the scenario, not in the application.
