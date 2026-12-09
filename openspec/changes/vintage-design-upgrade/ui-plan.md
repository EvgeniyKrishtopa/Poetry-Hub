# UI plan

A restyle: no screen gains or loses a state. States are the ones each screen has today.

| Screen | States | Components | Value source |
| --- | --- | --- | --- |
| Header and footer (every page) | loading, error | `SiteHeader` / `HeaderMenu`, `SiteFooter`, `CookieSettingsButton`, `Button`; the logo is a static image (light and dark files) | `mockup.html` tokens and buttons |
| Home `/` | empty, error | `HomeHero`, `HomeSection` / `SectionHeading`, `WorkCard`, `AuthorCard`, `HomeLatestWorks`, `HomeAbout` / `HomeJoinCta`, `ButtonLink` (`copper`, `onImage`) | `mockup.html` tokens and buttons |
| Authors list and author page | loading, error, empty | `PoemTitleList`, `AuthorPhoto`, `Alert` | `mockup.html` tokens and buttons |
| Poem and collection pages | loading, error, empty | `PoemView`, `MarkdownText`, `BreadcrumbsView` | `mockup.html` tokens and buttons |
| Sign-in and sign-up | loading, error, offline | `TextField`, `Button` (`copper` on sign-up, `outline` Google), `Alert` | `mockup.html` tokens and buttons |
| Account: poems and collections, forms, work board | loading, error, empty, offline | `PoemTitleList`, `SortableWorkBoard` / `BoardRow`, `ImagePicker`, `MarkdownEditor`, `ConnectionNotice`, `Button` (`copper` on create, `outline` on «Редактировать произведение» and «Редактировать сборник») | `mockup.html` tokens and buttons |
| Dialogs | loading, error | `Dialog`, `Button`, `ContactDialog` / `ContactForm` | `mockup.html` tokens and buttons |
| Cookie panel, not-found, error screens | error | `CookieConsentPanel`, `Button` | `mockup.html` tokens and buttons |
| Admin | loading, error, empty | `AdminUserList`, `BanUserDialog`, `Button` (palette, type and buttons only; titles and names in the text face) | `mockup.html` tokens and buttons |
