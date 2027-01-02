# 0038. The bundler drops what a page does not use from a feature's index

## Status

Accepted (owner, 2027-01-02, in `collapsible-collections-and-polish`, group 6).

## Context

A feature is imported only through its `index.ts`. The root layout takes two small server components from the admin
feature's index, and with them came every client component that index reaches: the admin pages and the drag-and-drop
library. The same held for every feature the layout touches, so every page measured loaded about the same 414 to 430 KB
of compressed scripts, guests' pages included.

Turbopack skips the unused modules behind an index only when it knows they do nothing on import. It can work that out
by reading a module, but for ours it did not.

## Decision

1. `package.json` has `"sideEffects": ["*.css"]`: a file of this app does nothing on import, except a stylesheet.
   Turbopack honours the field for the app's own files too.
2. `src/tests/bundle-side-effects.test.ts` fails when production code imports any other file of the app only for its
   side effects and the list does not name it, because the build would drop that file without a word.

## Consequences

**Positive**

- A guest's page loads 311 to 336 KB instead of 420 KB, and no guest's page loads the drag-and-drop library
  (measured on a production build, 2027-01-02, prefetched scripts included).
- It works for every feature and every later import, with no rule to remember when writing an index.

**Negative**

- A file that must run on import (a polyfill, a global setup) has to be added to the list by its path from the
  repository root (`./src/polyfill.ts`). The test says so. Tried on a production build: a listed file ran, an unlisted
  one did not.
- Next.js loads `src/instrumentation-client.ts` itself, and the file exports nothing. It is not on the list and the
  build keeps it: with a test DSN an error in the browser was sent to the tracker (Next.js 16.5.3). No test would notice
  if a later version dropped it, so check this again on a major upgrade of Next.js.
- A Client Component can import a plain value from a feature's index whose other exports are server-only: the build
  passes, because it skips them. Importing server code there still fails the build. Both tried on a production build
  (Next.js 16.5.3).
- In the account the library can still arrive early: a link to `/account/poems` prefetches that page's scripts.

## Alternatives Considered

- **A second public entry of the admin feature for the layout** — rejected: it needs an exception in the import rule and
  leaves the other features' unused code on every page.
- **Importing the two components by their full path** — rejected: it breaks the rule that a feature is used only through
  its index.
