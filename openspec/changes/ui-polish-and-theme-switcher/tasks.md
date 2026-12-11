## 1. Theme tokens and switch <!-- judgement-heavy -->

- [x] 1.1 Move colour tokens to `light-dark()` with `data-theme` overrides, check it on a production build, and update the tests that parse the dark block (FR-8, NFR-4)
- [x] 1.2 Add `features/theme`: the shared theme constants and guard, store and storage, inline head script, with tests for stored, junk and refused storage (FR-9)
- [x] 1.3 Add the header theme control (compact from 640 to 1023 px) and wire it into the root layout, with tests for its name and each choice (FR-8, NFR-5)
- [x] 1.4 Switch the logo to two theme-hidden images and pass the theme to Turnstile, with a test for each (FR-10, FR-8)
- [x] 1.5 Verify: build keeps `/`, `/privacy`, `/about` static; first paint with a stored dark choice has no flash (FR-9, NFR-3)

## 2. Hero button by visitor <!-- judgement-heavy -->

- [x] 2.1 Move `NEW_POEM_PATH` to shared config, add `HeroAuthorAction` in `features/authors` and the `authorAction` slot through `HomeSections` to `HomeHero`, with tests for guest, no public profile, public author, failed read and unknown session (FR-1)
  - make `authorAction` required in `HomeSectionsProps` and `HomeHeroProps` and drop the `= {}` default of `HomeSections`
- [x] 2.2 Verify `/` is still prerendered and the placeholder keeps the hero from shifting (NFR-3)

## 3. Home backgrounds and hover <!-- judgement-heavy -->

- [x] 3.1 Alternate section backgrounds by position and adjust the invitation frame, with a style test (FR-11, NFR-4)
- [x] 3.2 Add the grow-and-shift hover to latest titles and directory names, with style tests (FR-2, FR-3, NFR-1, NFR-2)

## 4. Whole pictures <!-- isolated -->

- [x] 4.1 Show illustrations whole on the poem page, in home cards and in the form preview, with tests (FR-7)

## 5. Cookie panel <!-- judgement-heavy -->

- [x] 5.1 Add the close button, with tests for success, failure and focus (FR-5, NFR-5)
- [x] 5.2 Slide the panel in and out, with tests for the leaving and failed states (FR-4, NFR-1)
- [x] 5.3 Give the panel the card fill, a top border and a shadow, with a style test; contrast rests on the existing `card-bg` pairs (FR-6, NFR-4)

## 6. Captcha centring and dark tab icon <!-- judgement-heavy -->

- [ ] 6.1 Centre the captcha widget in `TurnstileField` and render the compact size where the column is under 300 px, with tests (FR-12)
- [ ] 6.2 Add the dark colour set to `src/app/icon.svg` under the device-theme media query, with an asset test (FR-13)

## 7. Whole-change check <!-- judgement-heavy -->

- [ ] 7.1 Check `/`, `/authors`, a poem page, the cookie panel and the captcha forms in a browser at 320, 640, 896 and 1280 px, both themes and reduced motion, and the tab icon with a light and a dark device (FR-1 to FR-13)
- [ ] 7.2 Update `docs/design-system.md` (tokens, theme control, cookie panel, sections), the `theme` feature in `docs/architecture.md` and the theme store in `docs/state-management.md` (FR-6, FR-8)
- [ ] 7.3 Add a decision record for the theme mechanism, and a line in `docs/security-post-deploy.md` that a future `script-src` must hash the inline theme script (FR-9)
