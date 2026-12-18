# UI Plan

The change only removes interface; there is no new screen, component, state or mockup.

| Screen | States | Components | Value source |
| --- | --- | --- | --- |
| Site footer, every page (site-footer FR-3) | none of its own; the reset's loading and error states go away with «Настройки cookie» | `SiteFooter` (three items), `ContactDialog`, the shared footer link class | described |
| Every page, first visit (web-analytics FR-1) | none | no panel: `CookieConsentPanel` and `CookieSettingsButton` are deleted | described |

Task 3.1 removes the two deleted components from `docs/design-system.md` and updates its `SiteFooter` row.
web-analytics FR-2, FR-3, NFR-1 and NFR-2 have no visible outcome.
