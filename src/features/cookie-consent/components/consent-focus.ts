import { CONSENT_PANEL_ID, CONSENT_SETTINGS_BUTTON_ID } from "../model/cookie-consent.constants";

/*
 * How the footer's settings button and the panel share focus (design D4). The mark lives on the panel's own element,
 * so it goes away with the panel and a panel shown any other way never carries it.
 */

/** Focuses the panel, if it is on screen, and marks it as reached from the settings button. */
export function focusPanelFromSettings(): boolean {
  const panel = document.getElementById(CONSENT_PANEL_ID);
  if (!panel) return false;
  panel.dataset.reachedFromSettings = "true";
  panel.focus();
  return true;
}

export function wasReachedFromSettings(panel: HTMLElement): boolean {
  return panel.dataset.reachedFromSettings === "true";
}

export function focusSettingsButton(): void {
  const button = document.getElementById(CONSENT_SETTINGS_BUTTON_ID);
  button?.focus();
}
