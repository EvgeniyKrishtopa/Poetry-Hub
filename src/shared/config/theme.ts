/** The attribute on `<html>` that overrides the device's colour scheme. */
export const THEME_ATTRIBUTE = "data-theme";

export const THEME = { light: "light", dark: "dark" } as const;

export type Theme = (typeof THEME)[keyof typeof THEME];

/** Narrows a word read from the document or from storage. */
export function isTheme(value: string | null): value is Theme {
  return value === THEME.light || value === THEME.dark;
}

/** The theme chosen on this page, or `null` while the page follows the device. Browser only. */
export function readDocumentTheme(): Theme | null {
  const value = document.documentElement.getAttribute(THEME_ATTRIBUTE);
  return isTheme(value) ? value : null;
}
