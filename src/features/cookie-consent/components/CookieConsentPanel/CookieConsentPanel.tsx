"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, useTransition, type ReactElement } from "react";

import { PRIVACY_PATH } from "@/shared/config/constants";
import { Alert, Button } from "@/shared/ui";

import type { ConsentChoice } from "../../model/consent-record";
import { CONSENT_CHOICE, CONSENT_PANEL_ID } from "../../model/cookie-consent.constants";
import { COOKIE_CONSENT_COPY } from "../../model/cookie-consent-messages";

import styles from "./CookieConsentPanel.module.css";
import { submitConsent } from "./submit-consent";

const answerClass = `${styles.control} ${styles.answer}`;

/**
 * The non-modal bottom panel with the two answers. A saved answer needs no state here: setting the cookie
 * re-renders the page on the server, which then leaves the panel out.
 */
export function CookieConsentPanel(): ReactElement {
  const [saving, startSave] = useTransition();
  const [saveFailed, setSaveFailed] = useState(false);
  const headingId = useId();
  const pressedRef = useRef<HTMLButtonElement | null>(null);

  // The disabled button dropped the focus while saving: after a failure give it back, unless it has moved elsewhere.
  // No scrolling: the panel is already on screen.
  useEffect(() => {
    if (saving || !saveFailed) return;
    const focusWasDropped = document.activeElement === document.body;
    if (focusWasDropped) pressedRef.current?.focus({ preventScroll: true });
  }, [saving, saveFailed]);

  function save(choice: ConsentChoice, pressed: HTMLButtonElement): void {
    pressedRef.current = pressed;
    setSaveFailed(false);
    startSave(async () => {
      const saved = await submitConsent(choice);
      if (!saved) setSaveFailed(true);
    });
  }

  return (
    // Focusable by script only: the footer's settings button sends focus here.
    <section id={CONSENT_PANEL_ID} tabIndex={-1} aria-labelledby={headingId} aria-busy={saving} className={styles.panel}>
      <div className={`${styles.layout} mx-auto flex w-full max-w-4xl px-6 py-4`}>
        <div className="flex flex-1 flex-col items-start gap-2">
          <h2 id={headingId} className={`${styles.title} font-semibold`}>
            {COOKIE_CONSENT_COPY.title}
          </h2>
          <p className={styles.text}>{COOKIE_CONSENT_COPY.text}</p>
          <Link href={PRIVACY_PATH} className={`${styles.control} ${styles.privacyLink} ${styles.text} text-accent`}>
            {COOKIE_CONSENT_COPY.privacyLink}
          </Link>
        </div>
        <div className={`${styles.actions} flex flex-col gap-2`}>
          {saveFailed && <Alert tone="danger">{COOKIE_CONSENT_COPY.saveFailed}</Alert>}
          <div className={`${styles.buttons} flex`}>
            <Button className={answerClass} disabled={saving} onClick={(event) => save(CONSENT_CHOICE.all, event.currentTarget)}>
              {COOKIE_CONSENT_COPY.acceptAll}
            </Button>
            <Button className={answerClass} disabled={saving} onClick={(event) => save(CONSENT_CHOICE.necessary, event.currentTarget)}>
              {COOKIE_CONSENT_COPY.necessaryOnly}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
