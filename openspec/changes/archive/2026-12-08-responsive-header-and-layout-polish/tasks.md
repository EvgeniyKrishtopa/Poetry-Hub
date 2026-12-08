# Tasks

## 1. Upright poem text <!-- isolated -->

- [x] 1.1 Set poem text upright, emphasis italic, epigraph italic by its own rule with upright emphasis inside (author-poems FR-7); verify with tests on the style rules and a browser check of a poem page and the editor preview

## 2. Fluid sizes and label-wide buttons <!-- judgement-heavy -->

- [x] 2.1 Fluid text, page-title, padding, gap and home display tokens in `globals.css` with their floors; switch `SectionHeading`, `HomeHero`, `MarkdownText` headings, arbitrary heading sizes and the `text-3xl sm:text-4xl` pairs to them (layout-consistency FR-8, layout-consistency NFR-2); verify with tests on the token values and a browser check at 320, 896 and 1440 px
- [x] 2.2 `width: fit-content`, relative fluid font, em padding, 40 px minimum height and an `edge` prop in `Button` and `ButtonLink`, replacing the `-ml-4` classes; remove full-width overrides aimed at buttons (home hero, Google button, cookie panel, stacked dialog actions) and fix their layouts (layout-consistency FR-5, layout-consistency FR-6, layout-consistency FR-8); regular buttons 14 px, cookie panel to the mockup sizes and its row from 47.5em with a 360 px actions column; make dialog actions and cookie answers one wrapping right-aligned row (below 47.5em the cookie answers are stacked at the left edge with equal widths); verify with updated component tests and a browser width check at 320, 390 and 1440 px

## 3. Header and mobile menu <!-- judgement-heavy -->

- [x] 3.1 Create `features/site-header` with `SiteHeader` and `HeaderMenu`, compose it in the root layout with the existing nav items as direct children of the `nav` (`AuthStatus` returns a fragment; nav items drop `text-sm`) (site-header NFR-1); verify with tests and `npm run build`
- [x] 3.2 Collapsed layout below 40em and the open and close rules, including closing on a pathname change and ignoring Escape and presses inside a dialog; icon button, full-width panel, and closing after a successful sign-out through the `shared/lib/header-menu` context, and the sign-out failure shown under the header row through the same context (site-header FR-2, site-header FR-3); verify with component tests; remove the two scaffold ignores from knip.jsonc
- [x] 3.3 Fluid header sizes and one-line labels (site-header FR-1); verify in a browser at 320, 390, 640 (admin session), 896 and 1440 px
- [x] 3.4 Leave-guard behaviour inside the menu; both guards focus the link they block (site-header FR-4, poem-management edit-poem NFR-4); verify with tests on both leave guards, covering both edit forms and the collection poems form, and a browser check
- [x] 3.5 Add the «open menu» step to existing browser scenarios that need it and run them (site-header FR-2); verify they pass
- [x] 3.6 Menu motion: spring tokens in `globals.css`, the growing panel, rising items, two bars into a cross, reduced motion (site-header FR-5); verify with tests on the tokens and the stylesheet and a browser check at 390 and 1024 px

## 4. One page column <!-- judgement-heavy -->

- [x] 4.1 Align header, breadcrumbs and their placeholder, pages, loading and error screens, skeletons, home sections, cookie panel and footer to one column, switching their paddings and 24/32 px gaps to the `page-x`, `page-y`, `stack` and `block` spacing tokens; narrow forms left-aligned in it, except sign-in and sign-up, centred with their buttons and the texts under them; home card grids at most two columns; borderless controls aligned by text (layout-consistency FR-6, layout-consistency NFR-2); verify by measuring left and right edges in a browser at 390, 896 and 1440 px

## 5. Field motion <!-- judgement-heavy -->

- [x] 5.1 Label lift on focus and one shake on becoming invalid for editable email and password fields and the contact form's name and message, with spring tokens and reduced motion; the input itself untouched (form-motion FR-1, form-motion NFR-1); verify with tests and a browser check of the sign-in, sign-up and contact forms at 320 and 1440 px

## 6. Cookie panel in one column <!-- isolated -->

- [x] 6.1 Keep the cookie panel one column at every width: text across, answers under it, in a right-aligned wrapping row from 47.5em; measure the free room under the panel again (layout-consistency FR-10, layout-consistency FR-5, cookie-consent FR-5); verify with tests on the stylesheet and a browser check at 390, 768 and 1440 px, also at a 32 px default text size

## 7. Closing invitation width <!-- judgement-heavy -->

- [x] 7.1 Below 896 px let the closing invitation's frame span the screen's full width, without side borders or corners (layout-consistency FR-6; asked for by the owner on 2026-12-05); verify with a component test and a browser check at 320, 768 and 1440 px

## 8. Every page <!-- judgement-heavy -->

- [x] 8.1 Check every route in each session role at 320, 390, 640, 896 and 1440 px, record the table in the change folder and fix what breaks the rules (layout-consistency FR-9, layout-consistency FR-5, layout-consistency FR-6, layout-consistency FR-8); include the two longest one-line button labels at 320 px, the Google sign-up button and the poem edit form's return-to-poem button, which overflowed their column after group 2; verify with the completed table

## 9. Footer columns <!-- judgement-heavy -->

- [x] 9.1 Lay out the footer's items in one column below 420 px, two columns with 16 px between rows from 420 px, and one row from 900 px, the cookie alert across both columns, which also needs its classes in `features/cookie-consent` (`CookieSettingsButton`, today capped at 380 px from 600 px) (site-footer FR-3, layout-consistency FR-6, layout-consistency FR-9); verify with component tests (the alert's classes in `CookieSettingsButton`'s own test, since the footer test stubs it) and a browser check at 390, 420, 600, 640, 896, 899 and 900 px with the footer's right edge on the column and no horizontal scroll, at 600 px also with the clock in 2027 (the longer copyright), and at 32 px default text; add the result to `page-check.md`

## 10. Documents and verification <!-- isolated -->

- [x] 10.1 Update `docs/design-system.md` and `docs/architecture.md` for the header, button width, column, fluid tokens, poem style, cookie panel, and footer (site-header FR-2, layout-consistency NFR-2); verify the files name the real paths
- [x] 10.2 Full validation: typecheck, lint, test:coverage, build, knip (site-header NFR-1); verify all pass
