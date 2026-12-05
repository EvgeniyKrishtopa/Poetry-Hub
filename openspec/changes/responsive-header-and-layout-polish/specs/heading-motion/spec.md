## ADDED Requirements

### Requirement: A weight wave on the home page's section headings (FR-11)

Each section heading of the home page (featured works, authors, latest works, about, the closing invitation)
SHALL run one weight wave when at least half of it first comes into view, including a heading already in view
when the page opens; "in view" means inside the viewport, whether or not the cookie panel covers it. A swell SHALL
travel once along the heading's text in reading order (the first line, then the next), from before its first letter
to past its last, making the letters under it heavier: from the heading's resting weight 600 up to 900 at the
swell's centre. Positions are shares of the text's own length (the letters' resting widths summed), not of the
heading's box. A letter at distance d from the swell's centre aims at 600 + 300·exp(−(d/0.13)²). The centre follows
a spring (stiffness 150, damping 22) toward a target that sweeps from -0.2 to 1.2 on a cosine ease over 2.3 s; after
that every letter aims at 600, and the wave ends when the letters rest. Each letter's weight follows a spring
(stiffness 260, damping 22). Colour, size and opacity SHALL not change. The hero title and the headings of other
pages SHALL not move. A heading SHALL wave at most once while the page is shown: scrolling it out and back, or
restoring the page with Back or Forward, does not replay it; opening the home page anew by a link may.

Before and after the wave the heading SHALL look as it does today. During it no line SHALL rewrap and nothing
around the heading SHALL move. The heading's accessible name SHALL be its text at every moment.

#### Scenario: Scrolled into view
- **GIVEN** `/` with the authors section below the viewport
- **WHEN** the reader scrolls until its heading is in view
- **THEN** its letters grow heavier one after another from left to right and return to weight 600

#### Scenario: Only once
- **GIVEN** a heading whose wave has ended
- **WHEN** the reader scrolls it out of view and back
- **THEN** it does not move

#### Scenario: Name during the wave
- **GIVEN** a heading whose wave is running
- **WHEN** its accessible name is read
- **THEN** it is the heading's text

#### Scenario: Other headings
- **GIVEN** `/` and `/authors`
- **WHEN** the hero title or the authors page title comes into view
- **THEN** it does not move

### Requirement: The wave is optional and free (NFR-3)

With reduced motion asked for, no heading SHALL wave. Without JavaScript the heading SHALL show as today, and the
server-rendered page SHALL contain its text. The wave SHALL add no dependency and cause no horizontal scroll from
320 px.

#### Scenario: Reduced motion
- **GIVEN** a reader who asked for reduced motion
- **WHEN** a section heading comes into view
- **THEN** nothing moves
