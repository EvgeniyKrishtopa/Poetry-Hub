## MODIFIED Requirements

### Requirement: No internal detail on the error screen (FR-3)
The error screen SHALL show a reader no technical detail: not the thrown error's `message`, stack or `digest`, and no error code or reference of any kind. It SHALL show its text message, with an icon that is hidden from screen readers. The root layout's own error screen follows the same rule. (pre-deploy-security-hardening FR-18)

#### Scenario: Error with message and digest
- **GIVEN** an error with message "secret internal detail" and digest "abc123"
- **WHEN** the error screen renders
- **THEN** neither "secret internal detail" nor "abc123" is present
- **AND** no "Код ошибки" text is present
- **AND** the heading, the explanation and the "Повторить" button are shown

#### Scenario: Error without digest
- **GIVEN** an error with no `digest`
- **WHEN** the error screen renders
- **THEN** no "Код ошибки" text is present
- **AND** the same message, icon and button are shown

#### Scenario: Root layout error
- **GIVEN** the root layout throws an error that carries a `digest`
- **WHEN** the app's last-resort error screen renders
- **THEN** it shows the same message and icon, and no code
