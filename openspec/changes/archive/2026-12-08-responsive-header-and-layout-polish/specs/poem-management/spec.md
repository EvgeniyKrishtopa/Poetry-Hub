## MODIFIED Requirements

### Requirement: Accessible edit flow (edit-poem NFR-4)
The edit page SHALL have exactly one level-1 heading in its `main`. The add form's accessibility rules (poem-management NFR-7) SHALL hold for the edit form. The failure alert SHALL be a `role="alert"` element and receive focus; the saved notice and the offline notice SHALL be `role="status"` elements. The leave dialog SHALL be a modal dialog with an accessible name from its title, focus SHALL move into it on open; when it closes, focus SHALL return to the blocked link (link form; every browser, also those that do not focus a clicked link; responsive-header-and-layout-polish) or to «Выйти» when the author closes the sign-out form without leaving («Продолжить редактирование», ×, Escape; every browser; spec-clarify, 2026-11-03). If a save failed while the dialog was open, focus SHALL instead go to the failure alert when the dialog closes (spec-clarify, 2026-11-03). The stored and the new illustration previews SHALL have an empty `alt` (the field's label names them). A disabled save button SHALL be `disabled`, not only styled.

#### Scenario: Dialog focus
- **GIVEN** a changed form with focus on a header link
- **WHEN** the author presses Enter on it and then «Продолжить редактирование»
- **THEN** focus moves into the dialog on open and back to that header link on close

#### Scenario: Sign-out dialog focus
- **GIVEN** a changed form, and the author clicks «Выйти» with the mouse
- **WHEN** they press «Продолжить редактирование» or Escape
- **THEN** focus is on «Выйти»

#### Scenario: Save failed while the dialog was open
- **GIVEN** a save is sending and the leave dialog (either form) is open
- **WHEN** the save fails and the author then presses «Продолжить редактирование»
- **THEN** the failure alert shows above the form and has focus, and the form still holds the changes
