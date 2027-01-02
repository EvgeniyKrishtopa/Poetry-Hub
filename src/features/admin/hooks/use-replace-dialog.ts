"use client";

import { type RefObject, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

import type { HomeEntry } from "../model/home-entry.types";

import type { ReplaceDialog } from "./use-replace-dialog.types";

/**
 * Opens and closes the replacement dialog and decides whether its opener takes focus after it. Both elements are the
 * component's own.
 */
export function useReplaceDialog(
  dialogRef: RefObject<HTMLDialogElement | null>,
  openerRef: RefObject<HTMLButtonElement | null>,
): ReplaceDialog {
  const [entries, setEntries] = useState<readonly HomeEntry[] | null>(null);
  // The element `open` showed: `dialogRef` is already empty when a hidden page closes its dialog.
  const openedDialogRef = useRef<HTMLDialogElement | null>(null);
  // Every close ends in the same event, which comes after the code that asked for it has run.
  const isCancelRef = useRef(true);

  // Next keeps a left page mounted but hidden, and a modal left open there would block the next page.
  useLayoutEffect(
    () => () => {
      isCancelRef.current = false;
      openedDialogRef.current?.close();
    },
    [],
  );

  function open(nextEntries: readonly HomeEntry[]) {
    // The choices are in the DOM before the dialog opens, so it can move focus to the first one.
    flushSync(() => setEntries(nextEntries));
    isCancelRef.current = true;
    openedDialogRef.current = dialogRef.current;
    dialogRef.current?.showModal();
  }

  function closeAfterAnswer() {
    isCancelRef.current = false;
    openedDialogRef.current?.close();
  }

  // After an answer the message above the button takes focus, and on a hidden page nothing does.
  function handleClosed() {
    if (isCancelRef.current) openerRef.current?.focus();
  }

  return { entries, open, closeAfterAnswer, handleClosed };
}
