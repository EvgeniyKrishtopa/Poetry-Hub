# Spec Delta

## MODIFIED Requirements

### Requirement: Choose from the page (FR-8)
A signed-in admin whose session is `aal2` SHALL see a «Показать на главной» control on every public poem page and every public author page whose poem or author is not in its home list yet, including the admin's own poem and own author page (the moderation controls stay hidden there; this control checks only that the reader is an admin with the second factor). On the page of a poem or an author that is already in its home list the control SHALL NOT be rendered (collapsible-collections-and-polish FR-7). When the home list can't be read, the control SHALL be rendered. Pressing it SHALL add that poem or author at the end of its list; the button SHALL then go away, and the success message SHALL stay and take focus. A message SHALL NOT outlive the visit: returning within the site to a page the app still keeps SHALL show no earlier message and SHALL NOT move focus. A guest, a non-admin or an admin below `aal2` SHALL NOT see the control and the page SHALL NOT make an admin check for them beyond the existing one-per-request answer. At most 4 poems and at most 4 authors can be chosen: pressing it when the list is full SHALL change nothing and show a message that the limit is reached; pressing it for an entry chosen meanwhile (another tab, another admin) SHALL change nothing, say it is already shown, and the button SHALL go away with focus on the message.

#### Scenario: Admin adds a poem
- **GIVEN** an admin and 3 chosen poems
- **WHEN** the admin presses «Показать на главной» on a public poem page
- **THEN** the poem becomes the fourth chosen poem, «Показано на главной.» is shown and has focus, and the button is gone
- **AND** the next request for `/` lists it as the fourth card

#### Scenario: Limit reached
- **GIVEN** an admin and 4 chosen poems
- **WHEN** the admin presses the control on a fifth poem
- **THEN** nothing is written and a message says the limit of 4 is reached

#### Scenario: Already chosen
- **GIVEN** a poem and an author that are already chosen
- **WHEN** an admin opens the poem's page and the author's page
- **THEN** neither page renders «Показать на главной»

#### Scenario: Chosen meanwhile in another tab
- **GIVEN** a poem page opened while the poem was not chosen, and the poem chosen since in another tab
- **WHEN** the admin presses the control
- **THEN** nothing is written, «Уже показано на главной.» is shown and has focus, and the button is gone

#### Scenario: Removed from the home page
- **GIVEN** a poem an admin has just added from its page and then removed on `/admin/home`
- **WHEN** they return to the poem's page by link
- **THEN** «Показать на главной» is shown, and no «Показано на главной.» is

#### Scenario: The home list can't be read
- **GIVEN** an admin and a read of the home list that fails
- **WHEN** they open a public poem page
- **THEN** «Показать на главной» is shown, and the rest of the page renders

#### Scenario: Admin's own poem
- **GIVEN** an admin who has a public author profile and a poem of their own that is not chosen
- **WHEN** they open that poem's page
- **THEN** «Показать на главной» is shown and works
- **AND** the delete and add-to-review-list controls are not shown

#### Scenario: Author page
- **GIVEN** an admin and 2 chosen authors
- **WHEN** the admin presses the control on a public author page
- **THEN** the author becomes the third chosen author

#### Scenario: Guest sees no control
- **GIVEN** a signed-out visitor
- **WHEN** they open a poem page
- **THEN** no «Показать на главной» control is rendered

#### Scenario: Admin without the second factor
- **GIVEN** an admin with an `aal1` session
- **WHEN** they open a public poem page
- **THEN** no «Показать на главной» control is rendered
