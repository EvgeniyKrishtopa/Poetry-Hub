# Emphasis and epigraph styles were not checked on a poem page

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-05
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-13: the test plan's author-poems FR-7 rows «Emphasis» and «Emphasis in the epigraph» name a poem page. The
browser check saw those two styles only in the add form preview.

## Reproduce

No seeded poem holds emphasis or an epigraph, so a check of a seeded poem page cannot read them.

## Attempt 1 — 2026-12-05

- Isolated to: the verification data, not the code.
- Hypothesis: the check lacked a stored poem with both constructs.
- Expected effect: on the page of a poem with the text "> тихий *вечер*" and "тихий *вечер*", the epigraph is
  italic, its emphasis upright, the stanza upright and its emphasis italic.
- What actually happened: a poem with that text was added by a local seed author; its public page and own page showed exactly those four styles. The poem was then deleted. No code change.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: skipped, because it was a verification gap, not a product defect (author-poems FR-7 holds)
