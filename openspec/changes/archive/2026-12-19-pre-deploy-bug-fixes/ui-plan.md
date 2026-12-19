# UI plan

No new screen, component or visual design: one inherited wrap rule and one dropped class. Ordinary text looks as
it does today, so no Claude Design brief is written. The breadcrumb trail looks the same in every state.

| Screen | States | Components | Value source |
| --- | --- | --- | --- |
| Public author, poem and collection pages | loading, `NotFound` (unchanged) | `BreadcrumbsView`, `PoemTitleList` | described |
| Home | empty (unchanged) | `HomeHero`, `HomeFeaturedWorks`, `HomeAuthors`, `HomeLatestWorks` | described |
| `/account`, the author profile and every page under `/account/poems` | loading, `SessionUnavailableAlert`, offline (unchanged) | `BreadcrumbsView`, `PoemTitleList`, `PoemPageSkeleton` | described |
| Admin pages, dialogs and notices that quote a title or name | loading, empty (unchanged) | `AdminUserRow`, `UserStateBadge` | described |
| `/login`, `/signup`, `/reset-password`, `/about`, `/privacy` | loading (unchanged) | existing, only checked | described |
