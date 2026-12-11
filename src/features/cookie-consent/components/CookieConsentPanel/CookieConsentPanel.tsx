"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId, useRef, useState, useTransition, type ReactElement } from "react";

import { PRIVACY_PATH } from "@/shared/config/constants";
import { Alert, Button } from "@/shared/ui";

import type { ConsentChoice } from "../../model/consent-record";
import { CONSENT_CHOICE, CONSENT_CLOSE_GLYPH, CONSENT_PANEL_ID } from "../../model/cookie-consent.constants";
import { COOKIE_CONSENT_COPY } from "../../model/cookie-consent-messages";
import { focusSettingsButton, wasReachedFromSettings } from "../consent-focus";

import styles from "./CookieConsentPanel.module.css";
import { submitConsent } from "./submit-consent";
import { waitForSlide } from "./wait-for-slide";

const answerClass = `${styles.control} ${styles.answer}`;

/**
 * The non-modal bottom panel with the two answers. A saved answer needs no state here: setting the cookie
 * re-renders the page on the server, which then leaves the panel out.
 */
export function CookieConsentPanel(): ReactElement {
  const [saving, startSave] = useTransition();
  const [saveFailed, setSaveFailed] = useState(false);
  const pathname = usePathname();
  // On the privacy page the link would point to the page already open.
  const onPrivacyPage = pathname === PRIVACY_PATH;
  const headingId = useId();
  const panelRef = useRef<HTMLElement>(null);

  function save(choice: ConsentChoice): void {
    // The element, not the ref: the ref is empty once the saved answer has removed the panel.
    const panel = panelRef.current;
    setSaveFailed(false);
    startSave(async () => {
      // The save runs at once; the panel stays out until its slide down is over, however fast the save is.
      const slideDone = panel ? waitForSlide(panel) : Promise.resolve();
      const [saved] = await Promise.all([submitConsent(choice), slideDone]);
      if (!saved) {
        setSaveFailed(true);
        return;
      }
      // Read after the save: the settings button may have been used while it ran.
      if (panel && wasReachedFromSettings(panel)) focusSettingsButton();
    });
  }

  function handleAcceptAll(): void {
    save(CONSENT_CHOICE.all);
  }

  function handleNecessaryOnly(): void {
    save(CONSENT_CHOICE.necessary);
  }

  return (
    // Focusable by script only: the footer's settings button sends focus here.
    <section
      ref={panelRef}
      id={CONSENT_PANEL_ID}
      tabIndex={-1}
      aria-labelledby={headingId}
      aria-busy={saving}
      className={styles.panel}
    >
      <div className={styles.column}>
        {/* First in the panel and across the whole column: on a wide screen it reads on one line. */}
        {saveFailed && <Alert tone="danger">{COOKIE_CONSENT_COPY.saveFailed}</Alert>}
        <div className={styles.layout}>
          <div className={styles.text}>
            <h2 id={headingId} className={`${styles.heading} text-base font-semibold`}>
              {COOKIE_CONSENT_COPY.title}
            </h2>
            <p className="text-sm">{COOKIE_CONSENT_COPY.text}</p>
            {!onPrivacyPage && (
              <Link href={PRIVACY_PATH} className={`${styles.control} ${styles.privacyLink} text-sm text-accent`}>
                {COOKIE_CONSENT_COPY.privacyLink}
              </Link>
            )}
          </div>
          <div className={styles.buttons}>
            <Button className={answerClass} disabled={saving} onClick={handleAcceptAll}>
              {COOKIE_CONSENT_COPY.acceptAll}
            </Button>
            <Button className={answerClass} disabled={saving} onClick={handleNecessaryOnly}>
              {COOKIE_CONSENT_COPY.necessaryOnly}
            </Button>
          </div>
          {/* Last in the DOM, so it follows both answers in tab order; drawn in the heading's row. */}
          <button
            type="button"
            aria-label={COOKIE_CONSENT_COPY.close}
            disabled={saving}
            onClick={handleNecessaryOnly}
            className={`${styles.control} ${styles.close}`}
          >
            <span aria-hidden="true">{CONSENT_CLOSE_GLYPH}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
