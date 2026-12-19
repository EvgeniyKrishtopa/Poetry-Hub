# Spec Delta

## ADDED Requirements

### Requirement: Hosted providers match a Google-only launch (FR-8)
The hosted check SHALL also fail, naming the setting, unless the Email provider is off, the Google provider is on,
and new users are allowed to sign up.

#### Scenario: Email provider left on
- **GIVEN** the hosted Email provider is enabled
- **WHEN** the script runs
- **THEN** it exits non-zero naming that setting

#### Scenario: Sign-ups closed for everyone
- **GIVEN** new user sign-ups are disabled, or the Google provider is off
- **WHEN** the script runs
- **THEN** it exits non-zero naming that setting

#### Scenario: A field is missing from the answer
- **GIVEN** the API answer lacks one of the three fields
- **WHEN** the script runs
- **THEN** it exits non-zero
