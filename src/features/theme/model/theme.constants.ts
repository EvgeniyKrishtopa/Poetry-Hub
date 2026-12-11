import { THEME } from "@/shared/config/theme";

/** The `localStorage` key of the choice, kept as a plain word so the head script can read it. */
export const THEME_STORAGE_KEY = "theme";

/** What the reader can pick: a theme, or the device's own. `system` is never stored. */
export const THEME_CHOICE = { system: "system", ...THEME } as const;

export type ThemeChoice = (typeof THEME_CHOICE)[keyof typeof THEME_CHOICE];
