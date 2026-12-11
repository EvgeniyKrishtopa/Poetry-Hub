"use client";

import { useEffect, type ChangeEvent, type ReactElement } from "react";

import { THEME_CHOICE } from "../../model/theme.constants";
import { THEME_CHOICE_LABELS, THEME_CONTROL_LABEL } from "../../model/theme-messages";
import { useThemeStore } from "../../model/theme-ui.store";
import styles from "./ThemeSelect.module.css";

const CHOICES = Object.values(THEME_CHOICE);

/** The header's theme control: a native select with the three choices. */
export function ThemeSelect(): ReactElement {
  const choice = useThemeStore((state) => state.choice);
  const setChoice = useThemeStore((state) => state.setChoice);
  const syncFromDocument = useThemeStore((state) => state.syncFromDocument);

  // After mounting: the server and the first client render know nothing of the reader's browser.
  useEffect(() => {
    syncFromDocument();
  }, [syncFromDocument]);

  function handleChange(event: ChangeEvent<HTMLSelectElement>) {
    const { value } = event.target;
    const picked = CHOICES.find((one) => one === value);
    if (picked !== undefined) setChoice(picked);
  }

  return (
    <span className={styles.control}>
      <select aria-label={THEME_CONTROL_LABEL} value={choice} onChange={handleChange} className={styles.select}>
        {CHOICES.map((one) => (
          <option key={one} value={one}>
            {THEME_CHOICE_LABELS[one]}
          </option>
        ))}
      </select>
      <svg
        className={styles.icon}
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M8 20h8M12 16v4" />
      </svg>
      <svg
        className={styles.arrow}
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M6 9l6 6 6-6" />
      </svg>
    </span>
  );
}
