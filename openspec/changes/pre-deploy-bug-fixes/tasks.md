# Tasks

## 1. Owner's breadcrumb titles <!-- judgement-heavy -->

- [x] 1.1 `getOwnPoemTitle` waits for `getSessionState()` and reads nothing when signed out; tests cover signed
      out, signed in, unknown and the order of calls (FR-1, FR-2). Verify: `own-poem.test.ts` passes.
- [x] 1.2 The same for `getOwnCollectionTitle` (FR-1, FR-2). Verify: `own-collections.test.ts` passes.
- [x] 1.3 Rewrite the `readForMatch` comment in `BreadcrumbsLoader.tsx`: a signed-out render does reach the trail
      (sign-out), and the title reads check the session (FR-2). Verify: the comment matches the code.
- [x] 1.4 On a production build with local Supabase, open every owner page with an id, then sign out from one;
      the server log has no prerender error, no failed profile read and no `42501` (FR-1, FR-2). Verify: record
      the pages opened and the log result in the change's `page-check.md`.
      A clean server log is the proof that nothing reaches the error tracker; Sentry stays off.

## 2. Long words and the checklist <!-- judgement-heavy -->

- [x] 2.1 Add the inherited wrap rule to `body` in `globals.css` with a test that reads it (FR-3). Verify: the
      test passes.
- [x] 2.2 Remove `break-words` from the name in `NameFieldEditor` so it inherits the rule, with a test (FR-3).
      Verify: the test passes.
- [x] 2.3 Add the inherited wrap rule to the base rules in `docs/design-system.md` (FR-3). Verify: the row exists.
- [x] 2.4 In a browser at 320 and 390 px, with an 80-letter poem title and collection title, 60-letter name
      parts, and a long unbroken word in a poem's text, a collection's description and the author's «about» text, open the home, authors, author, poem, collection, account (the author profile included), every page under `/account/poems`, and the admin pages; no sideways
      scroll, no ordinary word broken, button labels on one line (FR-3). Also
      open the dialogs and notices that quote a title or a name, with the same data. Before opening
      home, feature the long-titled poem and the long-named author through the admin pages, so the cards show them. At 320 px open `/login`, `/signup`, `/reset-password`, `/about` and `/privacy` too. At 896 px open the home,
      poem and collection pages. Fix every broken ordinary word as design.md Risks says and name the changed files
      in `page-check.md`. Verify: a table in `page-check.md`.
- [x] 2.5 Tick the React `key` item in `docs/pre-deploy-checklist.md` as judged harmless, with the reason
      (NFR-1). Verify: the item reads ticked with the reason.
