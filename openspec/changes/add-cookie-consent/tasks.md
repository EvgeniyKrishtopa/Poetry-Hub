# Tasks

## 1. Consent record and server write path <!-- judgement-heavy -->

- [x] 1.1 Spike (cookie-consent FR-2, cookie-consent NFR-3): confirm with current Next.js docs (context7) and a throwaway probe that a cookie set or deleted in a Server Action re-renders a root-layout Suspense part and keeps client form state, including the unsaved draft of an edit page kept hidden while another page is shown (both for a save and for a reset); verify by recording the result in design.md D2
- [x] 1.2 Consent record model: constants, choice type, Zod schema, parse and build functions (cookie-consent FR-3, cookie-consent NFR-1); verify with unit tests for valid, junk, other-version, malformed-time, and extra-field values
- [x] 1.3 Server-only cookie dal: read, write, remove with the cookie attributes (cookie-consent FR-3, cookie-consent NFR-1); verify with tests on the options passed to the cookie store, in production and not
- [x] 1.4 Save and reset Server Actions with the feature's action client (cookie-consent FR-2, cookie-consent FR-4, cookie-consent NFR-1); verify with tests, including a rejected unknown choice

## 2. Consent panel <!-- judgement-heavy -->

- [ ] 2.1 Messages, panel Client Component with pending and failure states, anything but an explicit success handled as failure (`serverError`, `validationErrors`, rejected call), the latter through `reportRejectedCall` (cookie-consent FR-1, cookie-consent FR-2, cookie-consent FR-5); verify with component tests
- [ ] 2.2 `CookieConsent` wrapper owning the `<Suspense>` boundary, `CookieConsentContent` that renders the panel only without a valid answer, public API, placement after `SiteFooter` in the root layout (cookie-consent FR-1, cookie-consent FR-3, cookie-consent NFR-3); verify with tests and `npm run build`
- [ ] 2.3 Document the feature in docs/architecture.md and docs/state-management.md, add ADR 0033, and list the panel in docs/design-system.md (cookie-consent FR-1, cookie-consent NFR-1); verify the files name the real paths
- [ ] 2.4 Add the Contentful cookie section of the privacy policy to docs/pre-deploy-checklist.md and docs/environment.md Deploy checklist (cookie-consent FR-1); verify both list it (the pre-deploy checklist item was written on 2026-12-04, at the owner's request)

## 3. Footer settings button <!-- judgement-heavy -->

- [ ] 3.1 Settings button with reset, focus move to the panel and back after the answer (cookie-consent FR-2), and failure alert (rejected call through `reportRejectedCall`) (cookie-consent FR-4, cookie-consent FR-5); verify with component tests
- [ ] 3.2 Render it in `SiteFooter` after the contact button, stack the navigation items one per line below 600 px (approved mockup), and widen the client-side import exception in docs/architecture.md to both footer buttons, noting cookie-consent never imports site-footer; remove the scaffold ignore from knip.jsonc (site-footer FR-3, cookie-consent FR-4); verify with the footer tests and the doc text

## 4. Integration check <!-- isolated -->

- [ ] 4.1 Browser check on a running app: first visit, both answers, reload, settings reset, offline save and offline reset failure, no scroll or focus move on a first-visit answer, 390px width, no analytics request, existing replay scenarios still pass (only those the panel breaks get a step that answers it), the panel at most half of a 390×844 viewport (cookie-consent FR-1, cookie-consent FR-2, cookie-consent FR-4, cookie-consent FR-5, cookie-consent NFR-2); verify with web-qa results
- [ ] 4.2 Full validation: typecheck, lint, test:coverage, build, knip (cookie-consent NFR-3); verify all pass
