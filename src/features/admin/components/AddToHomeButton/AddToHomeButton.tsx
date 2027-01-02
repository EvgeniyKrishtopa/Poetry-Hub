"use client";

import { useEffect, useRef } from "react";

import { CONTENT_LANG } from "@/shared/config/constants";
import { Alert, Button, ConnectionNotice } from "@/shared/ui";

import { useAddToHome } from "../../hooks/use-add-to-home";
import { useReplaceDialog } from "../../hooks/use-replace-dialog";
import { ADD_TO_HOME_COPY } from "../../model/admin-messages";
import { describeAddToHomeResult } from "../../model/home-entry-notices";
import { ReplaceHomeEntryDialog } from "../ReplaceHomeEntryDialog/ReplaceHomeEntryDialog";

import type { AddToHomeButtonProps } from "./AddToHomeButton.types";

/** Pulls the button out by its side padding (16 px) when its wrapper is the first one in a row. */
const FIRST_IN_ROW_CLASS = "first:[&>button]:-ml-4";

/**
 * The button and its result line, shared by the poem and the author page (FR-8), and the dialog that replaces a chosen
 * entry when the list is full. For an entry already on the home page only the result line is left, and nothing at all
 * without one. Whether it is there comes from the server alone: every answer that says so refreshes the page.
 */
export function AddToHomeButton({ id, kind, isChosen }: AddToHomeButtonProps) {
  const messageRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const replaceDialog = useReplaceDialog(dialogRef, buttonRef);
  const { isPending, result, add, replace, replaceFailure, connectionStatus, isOnline } = useAddToHome(
    kind,
    id,
    replaceDialog,
  );

  // The button that had focus is disabled while the call runs and may be gone after it, so the message takes focus.
  useEffect(() => {
    if (result !== null) messageRef.current?.focus();
  }, [result]);

  const notice = result === null ? null : describeAddToHomeResult(result, kind);
  if (isChosen && notice === null) return null;

  // On the author page it starts its own line. On the poem page it ends a row of moderation buttons: below 50em that
  // row is a column, where `stacked` pulls it; from 50em up only its position does, since it is alone in the row on
  // the admin's own poem.
  const edge = kind === "author" ? "start" : "stacked";
  const rowClass = kind === "poem" ? FIRST_IN_ROW_CLASS : "";

  return (
    <div lang={CONTENT_LANG} className={`flex flex-col items-start gap-3 ${rowClass}`}>
      {!isChosen && <ConnectionNotice status={connectionStatus} />}
      {notice !== null && (
        // Focusable by script only.
        <div ref={messageRef} tabIndex={-1}>
          <Alert tone={notice.tone}>{notice.text}</Alert>
        </div>
      )}
      {!isChosen && (
        // `aria-disabled`, not `disabled`, while the connection isn't normal: focus can return here from the dialog.
        // `add` ignores the press.
        <Button
          ref={buttonRef}
          variant="ghost"
          edge={edge}
          disabled={isPending}
          aria-disabled={isOnline ? undefined : true}
          aria-busy={isPending}
          onClick={add}
          className="aria-disabled:opacity-50"
        >
          {ADD_TO_HOME_COPY.button}
        </Button>
      )}
      {!isChosen && replaceDialog.entries !== null && (
        <ReplaceHomeEntryDialog
          dialogRef={dialogRef}
          kind={kind}
          entries={replaceDialog.entries}
          isPending={isPending}
          connectionStatus={connectionStatus}
          failure={replaceFailure}
          onConfirm={replace}
          onClose={replaceDialog.handleClosed}
        />
      )}
    </div>
  );
}
