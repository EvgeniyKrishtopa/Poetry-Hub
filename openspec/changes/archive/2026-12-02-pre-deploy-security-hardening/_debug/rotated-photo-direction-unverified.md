# The rotated-photo test does not check that pixels end up upright

- Change: `pre-deploy-security-hardening`
- Called from: `code-review`
- First seen: 2026-11-28
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-08: FR-10 "Rotated photo" is checked only by swapped width and height on a one-colour image.

## Reproduce

Replace `.autoOrient()` with `.rotate(90)` in `shared/lib/image-file/reencode-image.ts` and run its tests: green,
twice.

## Attempt 1 — 2026-11-28

- Isolated to: `shared/lib/image-file/tests/reencode-image.test.ts`.
- Hypothesis: a one-colour source cannot show the turn's direction, and no test covers an image without the tag.
- Expected effect: with a two-colour source turned by its orientation tag, and an untagged image that must keep
  its size, the same break turns the tests red; unbroken, they pass.
- What actually happened: with the break the tests are red; without it they pass (4468 app tests, 940 database tests).
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 (the criterion existed and the code met it; a test now pins FR-10 "Rotated photo")
