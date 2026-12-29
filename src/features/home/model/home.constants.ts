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

/**
 * The picture under `public/` for a poem without one of its own. A replacement needs a new file name: under the old
 * one a cache may keep serving the old picture.
 */
export const WORK_COVER_PLACEHOLDER_PATH = "/poem-cover-placeholder.jpg";

/** The size `next/image` gets for a cover: it only states the box's 3:2 ratio, the card sets the width. */
export const WORK_COVER_WIDTH = 900;
export const WORK_COVER_HEIGHT = 600;

/** The cover's width hint for `next/image`: half of the full page column, half of the viewport in the narrower 2-column grid, all of it in 1. */
export const WORK_COVER_SIZES = "(min-width: 896px) 412px, (min-width: 640px) 50vw, 100vw";

/** The author card's round photo, in CSS pixels (96 px in the mockups); also its `sizes` hint. */
export const AUTHOR_PHOTO_SIZE = 96;

/** The icon of a missing author photo, in CSS pixels. */
export const PLACEHOLDER_ICON_SIZE = 40;

/** The title or name inside a whole-card link: red on the card's hover and keyboard focus. */
export const CARD_TITLE_HOVER_CLASSES =
  "transition-colors duration-150 group-hover:text-title-hover group-focus-visible:text-title-hover";
