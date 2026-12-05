/** At most this many featured poems, and at most this many project authors (the database caps both at 4, FR-2, FR-4). */
export const FEATURED_LIMIT = 4;

/** The latest-publications list shows this many poems (FR-5). */
export const LATEST_LIMIT = 4;

/** The author card's description is cut at this many characters, ending with «…» (FR-4). */
export const AUTHOR_DESCRIPTION_MAX_LENGTH = 120;

/** The hero's fallback image under `public/`, shown whenever the Home banner cannot be loaded (FR-B5). */
export const HERO_IMAGE_PATH = "/home-hero.jpg";

/** The key of the Greeting entry that holds the about section's title and message. */
export const ABOUT_GREETING_KEY = "about_project_home";

/** The key of the Greeting entry that holds the closing invitation's title and message. */
export const JOIN_GREETING_KEY = "call_to_action_signup";

/** A section heading's own weight, the one its stylesheet sets: every letter of the wave starts and ends here. */
export const WAVE_REST_WEIGHT = 600;

/** The weight a letter aims at when the swell's centre is on it. */
export const WAVE_PEAK_WEIGHT = 900;

/** The swell's width, as a share of the text's length: how fast the aim falls off away from the centre. */
export const WAVE_BELL_WIDTH = 0.13;

/** Where the swell's target starts and ends, in shares of the text's length: before the first letter, past the last. */
export const WAVE_SWEEP_FROM = -0.2;
export const WAVE_SWEEP_TO = 1.2;

/** How long the target takes to cross the text; after it every letter aims at the resting weight. */
export const WAVE_SWEEP_SECONDS = 2.3;

/** The spring that pulls the swell's centre after its target. */
export const WAVE_CENTRE_SPRING = { stiffness: 150, damping: 22 } as const;

/** The spring that pulls each letter's weight after its aim. */
export const WAVE_LETTER_SPRING = { stiffness: 260, damping: 22 } as const;

/** The springs are advanced in steps no longer than this, so a slow frame does not make them overshoot. */
export const WAVE_STEP_SECONDS = 1 / 240;

/** A longer gap between frames (a hidden tab, a busy page) counts as this much, so the wave does not jump. */
export const WAVE_MAX_FRAME_SECONDS = 1 / 15;

/** A letter rests when it is this close to the resting weight and moving slower than this, per second. */
export const WAVE_REST_DISTANCE = 0.5;
export const WAVE_REST_SPEED = 5;

/** A heading starts its wave when this share of it is in the viewport. */
export const WAVE_VISIBLE_SHARE = 0.5;

/** The cover box's width hint for `next/image`: half of the full page column, half of the viewport in the narrower 2-column grid, all of it in 1. */
export const WORK_COVER_SIZES = "(min-width: 896px) 412px, (min-width: 640px) 50vw, 100vw";

/** The author card's round photo, in CSS pixels (96 px in the mockups); also its `sizes` hint. */
export const AUTHOR_PHOTO_SIZE = 96;

/** The icon of a missing cover or photo, in CSS pixels. */
export const PLACEHOLDER_ICON_SIZE = 40;
