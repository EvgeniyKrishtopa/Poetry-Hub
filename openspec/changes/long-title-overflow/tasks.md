# Tasks

## 1. Limit of 60 and the migration <!-- judgement-heavy -->

- [x] 1.1 Set both title limits to 60 and update the unit tests that assert 80 and 81, including the collection edit path (FR-1); update the 80 limits in `docs/business-features.md` and in the two metadata test comments; verify `npm run test:coverage` passes and no title limit of 80 is left
- [x] 1.2 Add the migration of design D4 and update the SQL tests: 60 stored, 61 refused, an old 75-character title cut (FR-2); verify first with `npx supabase migration up` (no reset) that local long titles are cut, then that `supabase test db` passes for poems and collections after `supabase db reset`
- [x] 1.3 Update the two browser scenarios that use 80 (`long-poem-title-wraps`, `new-poem-form-validation`) (FR-1); verify they pass against the dev server
- [x] 1.4 Add to the deploy checklist in `docs/environment.md`: for a hosted database that already holds poems, dump, push with `--remote=<ref>` and deploy the app together (FR-2); verify the item is there

## 2. Title counter <!-- judgement-heavy -->

- [x] 2.1 Add the optional counter to `TextField`, linked by `aria-describedby`, with tests for text, error colour and description (FR-3); verify the tests pass
- [x] 2.2 Show the counter in the poem and collection forms, measured as each schema measures, with tests for add, edit and create (FR-3); verify the tests pass
- [x] 2.3 Check in a browser at 320 and 896 px that the counter and a field error share one row, error left and counter right, in both forms (FR-3); verify the scenario of the counter requirements and record the result
  - Result (2026-12-21, production build): add and edit, poem and collection forms, 320 and 896 px, 70 characters: error and «70 / 60» in one row, error at the field's left edge, counter at its right edge, both in the error colour, no sideways scroll

## 3. Line caps <!-- judgement-heavy -->

- [x] 3.1 Home: cap poem titles and author names at 2 lines in the featured cards, author cards and latest list, using an inner element per design D2, with tests (FR-4, NFR-1); verify the tests pass
- [x] 3.2 Cap titles at 2 lines in the author page lists, the lists of both collection pages (public and owner's), the board rows and the collection poems selection, with tests (FR-5, NFR-1); verify the tests pass
- [x] 3.3 Cap each breadcrumb label at 1 line, and give each its whole text as `title`, with tests for a link and the current item (FR-6, NFR-1); verify the tests pass
- [x] 3.4 Balance the headings of the poem view, both collection pages and the author page, with tests (FR-7); verify the test passes
- [x] 3.5 Add a «line caps» row next to «long words» in `docs/design-system.md` (FR-4, FR-5, FR-6); verify the row matches the code
- [x] 3.6 Check in a browser at 320, 390 and 896 px with 60-character titles and 60-letter names: line counts, «…», focus rings, latest-list hover, no sideways scroll (FR-4, FR-5, FR-6, FR-7); verify each scenario of the layout delta, both collection pages included, and record the result
  - Result (2026-12-22, production build, local data: author1 with 60-letter first and last names, a collection titled with one 60-letter word, three poems in it and one free poem, all four featured on `/`; scripted Chromium measurement, not the `web-qa-manual-tester` agent): 24 page-and-width measurements (home, author page, public collection, public poem, board, owner's collection, collection poems selection, owner's poem; each at 320, 390 and 896 px), none scrolls sideways. 192 capped elements, none above its cap, 63 of them cut. Every `h1` of a poem, collection and author is `text-wrap: balance` and shown whole (an author name of 121 characters takes 6 lines at 320 px, 4 at 896 px). Breadcrumb labels take 1 line, the long ones are cut and carry the whole text as `title`. Featured card link names hold the whole title and the whole name. Latest list: the title link shifts and scales (`matrix(1.04, 0, 0, 1.04, 6, 0)`) on hover and on keyboard focus, and keeps its solid outline on focus. Board handles stay 32×32 and selection checkboxes 18×18 at all three widths. Not checked: the «…» glyph by eye, and the light/dark themes
