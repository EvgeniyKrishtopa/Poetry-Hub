# UI plan

Screens with email delivery off. With it on, every screen is as today. Values come from the Claude Design
[canvas](https://claude.ai/artifact/J4TzxKMWTqSz5Km636MRTL) (boards listed in `proposal.md`, Mockups).

| Screen | States | Components | Value source |
| --- | --- | --- | --- |
| `/login` | default; offline or slow (above the Google button); error (`Alert` for a `google-*` value or a failed start); session-expired notice | `GoogleSignInButton` (`primary`, content width, centred), `ConnectionNotice`, `Alert`, `SessionExpiredNotice` | Claude Design |
| `/signup` | default; offline or slow; error (`Alert` for a `google-*` value or a failed start) | `GoogleSignInButton` (`primary`, content width, centred), `ConnectionNotice`, `Alert`; one new server component `SignUpPanel` (renders the existing `SignUpForm` or nothing) | Claude Design |
| `/admin/violations` (case row) | statuses «Ожидает решения», «Предупреждён», «Срок истёк»; offline (buttons disabled); error (`Alert` with the action's failure) | `ViolationCaseRow`, `Button`, `Alert`, `BanUserDialog`, `EarlyBlockDialog` | Claude Design |
| `/admin` and the author page (after block, ban, delete) | success line without email text; no «email not sent» line | `AdminUserRow`, `AdminActionNotice` | described |

The ground choice dialog (`GroundChoiceDialog`, on `/admin` and the public author pages) drops the warning sentence
under «Вредный текст»; value source: described.

`/reset-password` has no screen of its own when off (redirect to `/login`, FR-5).

Criteria with a visible outcome: FR-2, FR-3, FR-5, FR-9, FR-10, FR-11. All are covered.
