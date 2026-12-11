export const CONSENT_COOKIE_NAME = "cookie_consent";

/** Raising it makes every stored answer invalid, so each visitor is asked again. */
export const CONSENT_VERSION = 1;

const SECONDS_PER_DAY = 86_400;
const CONSENT_LIFETIME_DAYS = 180;

export const CONSENT_MAX_AGE_SECONDS = CONSENT_LIFETIME_DAYS * SECONDS_PER_DAY;

/** The panel's element id: the footer button finds and focuses the panel by it. */
export const CONSENT_PANEL_ID = "cookie-consent-panel";

/** The footer button's element id: after an answer the panel sends focus back to it. */
export const CONSENT_SETTINGS_BUTTON_ID = "cookie-consent-settings";

/** The close button's visible mark; its accessible name is the copy's `close`. */
export const CONSENT_CLOSE_GLYPH = "×";

export const CONSENT_CHOICE = {
  all: "all",
  necessary: "necessary",
} as const;
