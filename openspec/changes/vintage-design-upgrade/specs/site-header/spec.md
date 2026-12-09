## MODIFIED Requirements

### Requirement: Header scales with the viewport (FR-1)

The header's wordmark (the logo, visual-identity FR-1), navigation type, paddings and gaps SHALL grow with the viewport width from a floor at
320 px to their full size at 896 px: the wordmark's name from 16 to 18 px and its mark from 32 to 40 px, side padding from 16 to 24 px, vertical
padding and gaps from 12 to 16 px. In the row, navigation labels SHALL go from 14 px at full size to no less
than 13 px; in the opened panel they SHALL be 16 px. All navigation items, «Выйти» included, SHALL have the same
type size. These header sizes are an exception to the small-text rule of FR-8. A navigation label SHALL NOT wrap onto a second line, and the page SHALL
have no horizontal scroll from 320 px.

#### Scenario: Wide screen
- **GIVEN** a viewport 1440 px wide
- **WHEN** any page renders
- **THEN** the wordmark and the navigation stand on one row at their full size

#### Scenario: Narrower row
- **GIVEN** an admin session
- **WHEN** the viewport is 640 px wide
- **THEN** the wordmark and all navigation items stand on one row, smaller than at 896 px, none wrapped

#### Scenario: Smallest phone
- **GIVEN** a viewport 320 px wide
- **WHEN** any page renders
- **THEN** the wordmark and the menu button stand on one row and the page does not scroll sideways

### Requirement: Menu motion (FR-5)

Below 40em the menu SHALL move on springs: the panel's background grows down from the header and settles after one
small overshoot, the items rise into place one after another, and the button's two bars meet and turn into a
cross. Closing plays it back, the last item leaving first. The springs (stiffness, damping) SHALL be: panel 240,
22; items 260, 22, starting 80 ms after the press and 50 ms apart on opening and 30 ms apart on closing; bars 380,
24. Opening and closing SHALL take effect at once for assistive technology and the keyboard when the menu opens;
a closing menu SHALL leave the tab order once it has finished moving. With reduced motion asked for, the menu and
its icon SHALL change at once. From 40em the menu does not open, close or slide; the hover of single items is interaction-styling FR-6.

#### Scenario: Opening
- **GIVEN** a closed menu at 390 px
- **WHEN** the reader presses «Меню»
- **THEN** the panel grows from under the header, the items rise in one after another and the bars become a cross

#### Scenario: Closed after moving
- **GIVEN** an open menu at 390 px
- **WHEN** the reader closes it and the movement ends
- **THEN** no navigation item is visible or reachable by Tab

#### Scenario: Reduced motion
- **GIVEN** a reader who asked for reduced motion
- **WHEN** they open or close the menu
- **THEN** it appears or disappears at once
