# Test Plan

One row per Then. Requirement ids name their capability.

| Requirement | Tests | Level |
| --- | --- | --- |
| web-analytics FR-1, First visit: a view for each of two pages | On a deployment with Web Analytics on, a new browser opens `/`, follows the link to `/authors`; two views are sent | end-to-end (by hand, after deploy) |
| web-analytics FR-1, First visit: no consent panel | Root layout renders the analytics component and no consent panel | unit |
| web-analytics FR-2, query and fragment removed | Redaction function: query and fragment in, origin and path out; the component passes it to the package | unit |
| web-analytics FR-2, unreadable address | Redaction function returns nothing for an invalid URL | unit |
| web-analytics FR-3, admin on a public page | Not-admin gate renders nothing for an admin | unit |
| web-analytics FR-3, admin without second factor | Gate renders nothing for that access state | unit |
| web-analytics FR-3, role cannot be told | Gate renders nothing for an unreadable session and for an unavailable check | unit |
| web-analytics FR-3, `/admin` page | Redaction function returns nothing for `/admin` and `/admin/...` | unit |
| web-analytics FR-3, admin signs in after browsing | On the dev server: a guest view is logged first, then none after the admin signs in | end-to-end (by hand) |
| web-analytics NFR-1, no cookie or storage entry | On a deployment, a new browser opens `/`; cookies and storage hold no analytics entry | end-to-end (by hand, after deploy) |
| web-analytics NFR-2, build succeeds, pages not dynamic | `npm run build` without environment variables; read the route table | integration (build) |
| security-headers FR-8, analytics path skipped | Proxy matcher does not match `/_vercel/insights/view` | unit |
| security-headers FR-8, analytics addresses are fixed | The component passes the `/_vercel/insights/` view and event addresses to the package, and no script address | unit |
| security-headers FR-8, existing three scenarios | Existing header, static asset and dotted path tests stay green | unit |
| site-footer FR-3, links, order, single button | Footer component test: two links, one contact button, no «Настройки cookie», nothing to `/contact` | unit |
| site-footer FR-3, about and privacy pages open | Existing footer link scenario | end-to-end |
| site-footer FR-3, layout at 390, 420, 899, 600 and 900 px | Updated footer column scenario with three items | end-to-end |
| interaction-styling FR-6, footer button hover | Style test for the shared footer link class on the contact button | unit |
| layout-consistency Buttons FR-5, sign-in, phone, dialog | Existing `src/shared/ui/tests/Button.test.tsx`: the button style is as wide as its content; the rule itself is unchanged | unit |
| layout-consistency FR-6, one page column | Updated page column style test and scenario, without the panel | unit and end-to-end |
| cookie-consent removals | No source file or scenario refers to the panel; `npm run knip` is clean; scenarios for it are deleted | integration |

Unchanged FR-6 and FR-7 scenarios of `interaction-styling`, `layout-consistency` and `site-footer` that the panel
does not appear in are covered by their existing tests.
