/** The attribute on `<html>` that overrides the device's colour scheme. */
export const THEME_ATTRIBUTE = "data-theme";

export const THEME = { light: "light", dark: "dark" } as const;

export type Theme = (typeof THEME)[keyof typeof THEME];

/** The theme chosen on this page, or `null` while the page follows the device. Browser only. */
export function readDocumentTheme(): Theme | null {
  throw new Error("not implemented");
}
