"use client";

import type { ReactElement } from "react";

import { THEME } from "@/shared/config/theme";

import { toggleTheme } from "../../model/theme-in-effect";
import { THEME_TOGGLE_LABEL } from "../../model/theme-messages";
import { useThemeInEffect } from "../../model/use-theme-in-effect";
import styles from "./ThemeToggle.module.css";

const ICON_PROPS = {
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

/**
 * The header's theme button. Both icons are in the markup and the stylesheet shows one, so the icon is right before
 * the page is interactive; the pressed state is left off until then.
 */
export function ThemeToggle(): ReactElement {
  const theme = useThemeInEffect();
  const pressed = theme === null ? undefined : theme === THEME.dark;

  return (
    <button
      type="button"
      aria-label={THEME_TOGGLE_LABEL}
      aria-pressed={pressed}
      onClick={toggleTheme}
      className={styles.toggle}
    >
      <svg {...ICON_PROPS} className={styles.moon}>
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
      <svg {...ICON_PROPS} className={styles.sun}>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    </button>
  );
}
