## ADDED Requirements

### Requirement: Email and password fields move on springs (FR-1)

Every editable email or password field (sign in, sign up, new password, the contact form) SHALL react with
movement: on focus its label lifts a little on a spring (stiffness 420, damping 26) and returns on blur; when the
field becomes invalid it shakes sideways once on a spring (stiffness 700, damping 10, starting speed 420 px/s) and
comes to rest where it was. The input SHALL stay the browser's own: its text, caret, selection, autofill and
password masking are not hidden, copied or redrawn. Other fields SHALL not move.

#### Scenario: Focus
- **GIVEN** the sign-in form
- **WHEN** the reader focuses the password field
- **THEN** its label lifts and the typed password stays masked by the browser

#### Scenario: Error
- **GIVEN** the sign-in form
- **WHEN** a submit marks the email field invalid
- **THEN** the field shakes once, keeps focus handling and its error text as before

#### Scenario: Other fields
- **GIVEN** a form with a title field
- **WHEN** it is focused or invalid
- **THEN** nothing moves

### Requirement: Movement is optional (NFR-1)

With reduced motion asked for, no label SHALL lift and no field SHALL shake. The movement SHALL add no
dependency, change no field's layout size and cause no horizontal scroll from 320 px.

#### Scenario: Reduced motion
- **GIVEN** a reader who asked for reduced motion
- **WHEN** a field is focused or becomes invalid
- **THEN** nothing moves
