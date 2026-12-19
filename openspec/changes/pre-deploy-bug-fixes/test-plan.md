# Test plan

| Requirement | Test(s) | Level |
| --- | --- | --- |
| FR-1: the trail holds the title and a production build logs no prerender error or failed profile read | `own-poem` and `own-collections` tests: the session check settles before any profile read, and a signed-in or undecided session returns the title | unit |
| FR-1: the same, on a real production build | Owner pages with an id opened on `next build && next start`, server log read, recorded in `page-check.md` (by hand) | end-to-end |
| FR-2: a signed-out render reads no profile and logs nothing | `own-poem` and `own-collections` tests: signed out gives `unavailable`, with no profile or title read and no log line | unit |
| FR-2: sign-out leaves no `42501` line | Sign-out from an owner page on the production build, server log read, recorded in `page-check.md` (by hand) | end-to-end |
| FR-3: a long unbroken word does not scroll any page sideways | A test that reads `globals.css` for the inherited rule, and a `NameFieldEditor` test that the name carries no `break-words` | unit |
| FR-3: the same in a real layout, with ordinary words unbroken and button labels on one line | Browser check at 320, 390 and 896 px as tasks 2.4 lists it, table in `page-check.md` (by hand) | end-to-end |
| NFR-1: the checklist item is ticked with its reason | Review of `docs/pre-deploy-checklist.md` in the diff; no automated test | unit |
