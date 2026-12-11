import { THEME, THEME_ATTRIBUTE } from "@/shared/config/theme";

import { THEME_STORAGE_KEY } from "./theme.constants";

function readStoredChoice(): string | null {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY);
  } catch {
    // The browser refuses storage: the page follows the device.
    return null;
  }
}

/**
 * Puts the stored theme back on a document React has rebuilt, where the head script does not run again: the crash
 * screen that replaces the root layout. Browser only.
 */
export function applyStoredTheme(): void {
  const stored = readStoredChoice();
  if (stored === THEME.light || stored === THEME.dark) document.documentElement.setAttribute(THEME_ATTRIBUTE, stored);
}
