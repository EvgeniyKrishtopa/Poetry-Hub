## MODIFIED Requirements

### Requirement: Failed save (FR-5)
When saving or removing the answer fails, the page SHALL stay as it is, with no error screen, and show a danger alert «Не удалось сохранить выбор. Проверьте соединение и попробуйте ещё раз.»: in the panel at its very top, across its whole column and above its heading, and for the footer's control next to it. The control used SHALL be usable again. While a request runs, that control's buttons SHALL be disabled. A disabled footer button SHALL be dimmed, the one exception to its link look. The alert SHALL be removed as soon as the next attempt starts, and shown again only if that attempt fails.

#### Scenario: No connection
- **GIVEN** the panel is shown and the browser has gone offline
- **WHEN** the visitor activates «Принять все»
- **THEN** the panel stays with the alert above its heading, and both buttons are enabled again

#### Scenario: Failed reset
- **GIVEN** the visitor has answered, the panel is hidden, and the browser has gone offline
- **WHEN** they activate «Настройки cookie»
- **THEN** the page stays, the alert appears next to that button, and the button is enabled again

#### Scenario: While a request runs
- **GIVEN** a save or a reset is in progress
- **WHEN** the control is inspected
- **THEN** its buttons are disabled, and a disabled footer button is dimmed

#### Scenario: Retry
- **GIVEN** the failure alert is shown
- **WHEN** the visitor tries again
- **THEN** the alert is removed while the request runs, and returns only if it fails again
