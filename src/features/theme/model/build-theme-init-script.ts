import { THEME, THEME_ATTRIBUTE } from "@/shared/config/theme";

import { THEME_STORAGE_KEY } from "./theme.constants";

/**
 * The source of the script that runs before the first paint: it reads the stored choice and sets the theme
 * attribute for `light` or `dark` only, and does nothing when storage throws.
 */
export function buildThemeInitScript(): string {
  const key = JSON.stringify(THEME_STORAGE_KEY);
  const attribute = JSON.stringify(THEME_ATTRIBUTE);
  const light = JSON.stringify(THEME.light);
  const dark = JSON.stringify(THEME.dark);
  return `(function(){try{var t=localStorage.getItem(${key});if(t===${light}||t===${dark})document.documentElement.setAttribute(${attribute},t)}catch(e){}})()`;
}
