# Tasks

The mockup is `mockup.html` in this folder, approved 2026-12-08.

## 1. Palette and type <!-- judgement-heavy -->

- [x] 1.1 Extend the token contrast test with the pairs of design "Contrast checking", the new tokens of D1 the danger resting tint (D6) and the hue limit of FR-3 (NFR-2, FR-3)
- [x] 1.2 Apply the D1 token values in both themes, `color-scheme`, and the base focus ring (FR-3, NFR-1)
- [x] 1.3 Declare Prata and Noto Sans in `fonts.ts`, wire both layouts, remove Literata and Geist Sans, delete the two module `--font-serif` declarations, update the `next/font/google` mocks in `root-layout.test.tsx` and `global-error.test.tsx` (FR-4, NFR-5)
- [x] 1.4 Apply the display face to poem titles, collection titles and author names, the collection page headings included (not breadcrumbs or admin; the small author name under a poem title keeps the text face); make the home style test require no own `font-family` on those headings (FR-4)
- [x] 1.5 Verify: tests for type roles and for no raw colour or named family in component styles, with the exemptions of NFR-1 (FR-4, NFR-1)

## 2. Buttons <!-- judgement-heavy -->

- [x] 2.1 Restyle the existing variants: `primary` shifts toward copper, `ghost` and `onImage` tint, `danger` fills red; add `outline` on the listed actions (FR-8)
- [x] 2.2 Add the `copper` variant and use it on the listed main actions (FR-9)
- [x] 2.3 Verify: component tests for variant use and style tests for the hover transitions and reduced motion (FR-8, FR-9, NFR-3)

## 3. Title hover and card accents <!-- judgement-heavy -->

- [x] 3.1 Add the red title hover on the listed surfaces, including `BoardRow.module.css` (FR-5)
- [x] 3.2 Add the card border and lift (removing `--card-bg-hover`) and the section heading rule (FR-10, NFR-3, NFR-4)
- [x] 3.3 Verify: style tests for the card accent and heading rule (FR-10); tests for card hover, keyboard focus, the unchanged muted author name and the work board (FR-5)

## 4. Menu hover and cursor <!-- judgement-heavy -->

- [x] 4.1 Add the header and footer item hover (FR-6, NFR-3, NFR-4)
- [x] 4.2 Add the pen cursor and remove the overriding pointer styles, update the `cursor-pointer` assertion in `ContactDialog.test.tsx` (FR-7, NFR-5)
- [x] 4.3 Verify: style tests for reduced motion, no layout-changing property, cursor exclusions, and that dialog buttons inside the footer and disabled items are not targeted (NFR-3, NFR-4, FR-6, FR-7)

## 5. Logo and tab icon <!-- judgement-heavy -->

- [x] 5.1 Add `public/logo-light.svg` and `public/logo-dark.svg` (supplied drawings, provenance block removed) and show them as the header logo, growing with the viewport (FR-1, NFR-5)
- [x] 5.2 Add `src/app/icon.svg` and replace `favicon.ico` with one drawn the same (FR-2)
- [x] 5.3 Verify: header link name test, the dark source, icon files present, page titles unchanged (FR-1, FR-2)
- [x] 5.4 Verify in the browser: the tab shows the icon, the header height follows the logo and the mark starts on the column edge (FR-1, FR-2)

## 6. Whole-site check <!-- judgement-heavy -->

- [x] 6.1 Browser check of every page at 320, 640, 1280 and 1440 px in both themes (including Firefox dark for the logo), with the logo's one row, hover states' contrast, focus rings, cursor (on a production build, where the cursor `url()` must be unchanged) and network (FR-1, FR-3, FR-6, FR-7, NFR-2, NFR-5) <!-- deferred: docs/deferred.md -->
- [x] 6.2 Refresh `docs/design-system.md` from the code (NFR-1)
