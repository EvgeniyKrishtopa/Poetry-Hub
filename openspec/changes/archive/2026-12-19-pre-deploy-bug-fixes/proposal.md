# Proposal

## Why

A check of `main` before the first deploy (2026-12-18) found two defects a visitor or the owner would meet in
production. The owner's pages with an id log a prerender error and send one false event to the error tracker on
every visit, and one long unbroken word in a title or a name widens the page far past a phone screen.

## What Changes

- The breadcrumb trail of the owner's poem and collection pages reads the title only after the request's session
  check, and reads nothing for a signed-out request. This also removes the `42501` log line on sign-out.
- Long unbroken words wrap on every page: no poem title, collection title or author name scrolls a page sideways.
- The pre-deploy checklist item about the React `key` warning on the home page is ticked as judged harmless.

## Requirements

- **FR-1** Opening an owner's page with a poem or collection id on a production build logs no prerender error and
  no failed profile read, and reports nothing to the error tracker.
  - Given a signed-in author with a public profile on a production build, when they open `/account/poems/<their poem id>`, then the
    trail ends with the poem's title and the server log has neither error.
- **FR-2** A render of those trails for a signed-out request reads no profile and logs no failure.
  - Given a signed-in author on `/account/poems/<id>`, when they sign out, then they leave the page and the
    server log has no `42501` line.
- **FR-3** A long word without spaces in what an author writes (titles, names, the «about» text, poem text,
  collection description) never makes a page scroll horizontally.
  - Given a poem whose title is one 80-letter word, when its page is opened at 320 px, then the title wraps and
    the page does not scroll sideways.
- **NFR-1** The pre-deploy checklist records why the React `key` warning is harmless.
  - Given `docs/pre-deploy-checklist.md`, when the item is read, then it is ticked and states the reason.

## Out of Scope

- The rest of the deploy preparation (`vercel.json`, Node 24, the 4 MB upload limit, the keep-alive workflow,
  ADR 0017): a later change.
- Kept as is: a missing public collection or author answers 200 with `noindex` (decided in
  `author-not-found-404`).
- Kept as is: Back shows the deleted-collection notice again (`docs/deferred.md`, delete-poem 3.1).
- Kept as is: the 404 in edit-poem after an expired token and right after creating a poem (dev and tests only).
- Changing the React `key` warning itself: it comes from the documented interleaving of an element prop through
  the cached `HomeSections`, and a production build prints no key warnings.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `breadcrumbs`: the owner's title read waits for the session check and is skipped when signed out.
- `layout-consistency`: long unbroken words wrap instead of widening the page.

## Impact

- `src/features/poem-management/dal/own-poem.ts`, `src/features/collection-management/dal/own-collections.ts` and
  their tests.
- `src/app/globals.css`, `src/features/authors/components/NameFieldEditor/NameFieldEditor.tsx`.
- A comment in `BreadcrumbsLoader.tsx` that says a signed-out request never reaches the trail.
- `docs/design-system.md` (the new base rule).
- `docs/pre-deploy-checklist.md`, `PROGRESS.md`.
- Any component where the browser check finds an ordinary word broken (design.md, Risks).
- No schema, API, dependency or configuration change.
