"use client";

import { useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";

import { reportRejectedCall } from "@/shared/lib/error-reporting/report-rejected-call";
import { useHeaderMenu } from "@/shared/lib/header-menu/header-menu-context";
import { Button } from "@/shared/ui";

import { signOutAction } from "../../actions/auth.actions";
import { SIGN_OUT_FAILED_MESSAGE } from "../../model/auth-messages";
import { SIGN_OUT_STATUS } from "../../model/auth.constants";
import { signOutWithConfirmation } from "./sign-out-with-confirmation";
import styles from "./SignOutButton.module.css";

/**
 * The header's "Sign out". On success the action refreshes the server tree, which re-renders
 * the header as "Sign in", and the header's menu is told to close; this component only keeps the
 * failure state (design D2). A page with unsaved edits is asked first (edit-poem design D10).
 */
// implements NFR-4 of add-supabase-auth: token utilities only, no color literals
export function SignOutButton() {
  const [signingOut, startSignOut] = useTransition();
  const [signOutFailed, setSignOutFailed] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const { closeMenu, errorSlot } = useHeaderMenu();

  // Disabled only while the request is sending, never while the page's question is open.
  function send() {
    setSignOutFailed(false);
    startSignOut(async () => {
      let ok = false;
      try {
        ok = (await signOutAction()).data?.ok === true;
      } catch (error) {
        // A failed call means the cookies may still exist: stay signed in and say so.
        reportRejectedCall("[auth] sign out call rejected", error);
      }
      if (ok) closeMenu();
      else setSignOutFailed(true);
    });
  }

  async function signOut() {
    const outcome = await signOutWithConfirmation(send);
    // The author chose to stay: focus back here by hand, the dialog's own restore isn't reliable everywhere.
    if (outcome.status === SIGN_OUT_STATUS.stayed) buttonRef.current?.focus();
  }

  // Inline text: a boxed Alert would be too heavy for the header.
  function renderFailure() {
    const message = (
      <p role="alert" className="text-sm font-medium text-danger">
        {SIGN_OUT_FAILED_MESSAGE}
      </p>
    );
    // Under the header row, so it outlives a closed menu; outside a menu, beside the button.
    if (errorSlot === null) return message;
    return createPortal(message, errorSlot);
  }

  return (
    <div className={`${styles.wrapper} flex items-center gap-3`}>
      {signOutFailed && renderFailure()}
      <Button ref={buttonRef} variant="ghost" className={styles.signOut} onClick={signOut} disabled={signingOut}>
        Выйти
      </Button>
    </div>
  );
}
