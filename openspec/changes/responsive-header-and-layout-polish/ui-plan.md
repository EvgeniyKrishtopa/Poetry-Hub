# UI plan

State names come from `docs/design-system.md` section 4. Values come from the approved Claude Design boards listed in
`proposal.md`, «Mockups»; «described» marks a screen with no board of its own, which follows the shared rules.

| Screen | States | Components | Value source |
| --- | --- | --- | --- |
| Header, row (from 640 px): guest, signed-in, admin | loading (session placeholder), error (sign-out failure, a line under the header row, right) | existing: `Button`, `HeaderAuthPlaceholder`; new: `SiteHeader` (feature `site-header`, header leaves `app/`) | Claude Design 71 |
| Header, menu (below 640 px): closed, open | loading (placeholder takes no row), error (sign-out failure, a line under the header row, left; stays when the menu closes) | existing: `Button`; new: `HeaderMenu` (menu button and panel need client state) | Claude Design 71 |
| Home `/` | empty (data sections absent) | existing: `HomeHero`, `HomeSection` / `SectionHeading`, `WorkCard`, `AuthorCard`, `HomeFeaturedWorks` / `HomeAuthors` / `HomeLatestWorks`, `HomeAbout` / `HomeJoinCta`, `ButtonLink` | Claude Design 72 |
| Sign in, sign up, reset password, admin verify | error | existing: `TextField`, `Button`, `Alert`, `TurnstileField` (sign in and sign up: narrow form centred on the page, buttons and texts centred in it; reset password and admin verify: narrow form at the column's left edge) | Claude Design 73; centring described |
| Public reading pages: authors, author, poem, collection, about, privacy | loading, error, empty | existing: `AuthorPhoto`, `PoemTitleList`, `PoemView`, `MarkdownText`, `BreadcrumbsView` | Claude Design 74 (poem); others described |
| Account and management pages, forms and skeletons | loading, error, empty, offline | existing: `Button`, `ButtonLink`, `TextField`, `MarkdownEditor`, `ImagePicker`, `SaveNotice`, `ConnectionNotice`, `SortableWorkBoard` / `BoardRow`, `SessionUnavailableAlert` | Claude Design 75; others described |
| Admin pages | loading, error, empty | existing: `AdminUserList`, `AdminUserRow`, `AdminListSkeleton`, `UserStateBadge`, `Button` | described |
| Dialogs: leave, delete, ban, contact | error | existing: `Dialog`, `BanUserDialog`, `ContactDialog` / `ContactForm`, `Button` (wrapping right-aligned actions) | Claude Design 76 (kept `danger`); others described |
| Cookie panel and footer | error (failed save or reset) | existing: `CookieConsentPanel`, `CookieSettingsButton`, `Button` | Claude Design 77 (footer as today); answers under the text described |
| Home section headings: at rest, waving | — | existing: `SectionHeading`; new: `WaveText` in `features/home` (observer and frame loop need a client component) | described |
| Route-level loading, error, not found | loading, error | existing: `Loading`, `RootError`, `NotFound`, `Button` | described |
