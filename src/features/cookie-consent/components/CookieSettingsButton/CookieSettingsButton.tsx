"use client";

import { useEffect, useRef, useState, useTransition, type ReactElement } from "react";

import { Alert } from "@/shared/ui";

import { CONSENT_SETTINGS_BUTTON_ID } from "../../model/cookie-consent.constants";
import { COOKIE_CONSENT_COPY } from "../../model/cookie-consent-messages";
import { focusPanelFromSettings } from "../consent-focus";

import type { CookieSettingsButtonProps } from "./CookieSettingsButton.types";
import { submitReset } from "./submit-reset";

// `text-muted` repeats the footer links' resting colour, so a disabled button doesn't light up under the pointer.
const dimmedClass ="cursor-pointer disabled:cursor-default disabled:opacity-50 disabled:hover:text-muted";

/**
 * The footer's button that brings the consent panel back: it only focuses a panel already on screen, and otherwise
 * removes the stored answer. Renders its own items of the footer's list, so a failure alert gets a row of its own.
 */
export function CookieSettingsButton({ triggerClassName }: CookieSettingsButtonProps): ReactElement {
  const [resetting, startReset] = useTransition();
  const [resetFailed, setResetFailed] = useState(false);
  const focusAfterReset = useRef(false);

  // The transition is over once the page the server re-rendered, panel included, is in the document (design D4).
  useEffect(() => {
    if (resetting || !focusAfterReset.current) return;
    focusAfterReset.current = false;
    focusPanelFromSettings();
  }, [resetting]);

  function handleClick(): void {
    setResetFailed(false);
    const panelOnScreen = focusPanelFromSettings();
    if (panelOnScreen) return;
    startReset(async () => {
      const removed = await submitReset();
      if (removed) focusAfterReset.current = true;
      else setResetFailed(true);
    });
  }

  return (
    <>
      <li>
        <button
          type="button"
          id={CONSENT_SETTINGS_BUTTON_ID}
          disabled={resetting}
          aria-busy={resetting}
          onClick={handleClick}
          className={`${triggerClassName} ${dimmedClass}`}
        >
          {COOKIE_CONSENT_COPY.settings}
        </button>
      </li>
      {resetFailed && (
        // In the two-column footer, zero own width and then the full row: the text wraps instead of widening the columns.
        <li className="flex basis-full self-stretch min-[26.25em]:col-span-2 min-[26.25em]:w-0 min-[26.25em]:min-w-full min-[56.25em]:w-auto min-[56.25em]:justify-end">
          <Alert tone="danger" className="w-full min-[56.25em]:max-w-95">
            {COOKIE_CONSENT_COPY.saveFailed}
          </Alert>
        </li>
      )}
    </>
  );
}
