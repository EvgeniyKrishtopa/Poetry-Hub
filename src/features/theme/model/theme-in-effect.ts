/*
 * The theme in effect is never stored a second time: it is the document's theme attribute, else the device's
 * colour scheme, read at the moment it is needed (design D2). Browser only.
 */
import { THEME, THEME_ATTRIBUTE, readDocumentTheme, type Theme } from "@/shared/config/theme";

import { DARK_SCHEME_QUERY, THEME_STORAGE_KEY } from "./theme.constants";

/** Those to tell after a press: the attribute changes without an event of its own. */
const pressListeners = new Set<() => void>();

export function readThemeInEffect(): Theme {
  const chosen = readDocumentTheme();
  if (chosen !== null) return chosen;

  const darkScheme = window.matchMedia(DARK_SCHEME_QUERY);
  return darkScheme.matches ? THEME.dark : THEME.light;
}

/** Calls `onChange` after a press and on a device change; returns the way to stop. */
export function subscribeToTheme(onChange: () => void): () => void {
  const darkScheme = window.matchMedia(DARK_SCHEME_QUERY);
  darkScheme.addEventListener("change", onChange);
  pressListeners.add(onChange);
  return () => {
    darkScheme.removeEventListener("change", onChange);
    pressListeners.delete(onChange);
  };
}

function storeTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // The browser refuses storage: the choice still holds until the page is reloaded.
  }
}

/** Switches to the opposite of the theme in effect and remembers it; from then on the device is not followed. */
export function toggleTheme(): void {
  const current = readThemeInEffect();
  const next = current === THEME.dark ? THEME.light : THEME.dark;
  document.documentElement.setAttribute(THEME_ATTRIBUTE, next);
  storeTheme(next);
  pressListeners.forEach((listener) => listener());
}
