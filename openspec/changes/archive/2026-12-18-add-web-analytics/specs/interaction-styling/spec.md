# Spec Delta

## MODIFIED Requirements

### Requirement: Menu item hover (FR-6)
Every header navigation item and footer item SHALL, on hover and keyboard focus, sway once like a pendulum (tilting one way,
then the other, then settling; about 3° and 0.5 s), take the accent colour and look bolder. The hover reaction applies only on
devices that can hover; a tap on a touch screen SHALL trigger none of it. A disabled item SHALL not react. The logo and the menu button are excluded.

#### Scenario: Header item
- **GIVEN** a wide screen with a mouse
- **WHEN** the pointer enters «Наши авторы»
- **THEN** the item sways once, changes colour and looks bolder

#### Scenario: Footer button
- **GIVEN** a device that can hover and the «Связаться с нами» button
- **WHEN** the pointer enters «Связаться с нами»
- **THEN** it reacts the same way as the footer links
