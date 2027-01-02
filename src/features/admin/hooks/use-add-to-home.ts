"use client";

import { useLayoutEffect, useRef, useState } from "react";

import { useConnection } from "@/shared/lib/network/use-connection";

import { addHomeAuthorAction } from "../actions/add-home-author.actions";
import { addHomePoemAction } from "../actions/add-home-poem.actions";
import { replaceHomeEntryAction } from "../actions/replace-home-entry.actions";
import { HOME_DB_STATUS } from "../model/home-entry.constants";
import type {
  HomeActionResult,
  HomeAddResult,
  HomeAddStatus,
  HomeEntryKind,
  HomeFailureReason,
  HomeReplaceStatus,
  ReplaceHomeEntryInput,
} from "../model/home-entry.types";

import { callCaseAction } from "./call-case-action";
import type { UseAddToHomeResult } from "./use-add-to-home.types";
import type { ReplaceDialog } from "./use-replace-dialog.types";

async function runAdd(kind: HomeEntryKind, id: string): Promise<HomeAddResult | undefined> {
  if (kind === "poem") {
    const response = await addHomePoemAction({ poemId: id });
    return response.data;
  }
  const response = await addHomeAuthorAction({ authorProfileId: id });
  return response.data;
}

async function runReplace(input: ReplaceHomeEntryInput): Promise<HomeActionResult<HomeReplaceStatus> | undefined> {
  const response = await replaceHomeEntryAction(input);
  return response.data;
}

/**
 * The calls of one control: an add, and the replacement it leads to when the list is full. The database alone knows
 * whether the list is full, so a press always adds first.
 */
export function useAddToHome(kind: HomeEntryKind, id: string, replaceDialog: ReplaceDialog): UseAddToHomeResult {
  const { status: connectionStatus, isOnline } = useConnection();
  const [isPending, setIsPending] = useState(false);
  const [result, setResult] = useState<HomeActionResult<HomeAddStatus | HomeReplaceStatus> | null>(null);
  const [replaceFailure, setReplaceFailure] = useState<HomeFailureReason | null>(null);
  // Set synchronously: a second press can arrive before the pending state disables the button.
  const inFlightRef = useRef(false);
  const wasHiddenSincePressRef = useRef(false);

  // Next keeps a left page mounted but hidden, and a message must not outlive the visit: hiding the page clears the
  // one shown and gives up the one on its way, also when the admin is back before the answer arrives.
  useLayoutEffect(
    () => () => {
      wasHiddenSincePressRef.current = true;
      setResult(null);
    },
    [],
  );

  function startCall() {
    inFlightRef.current = true;
    wasHiddenSincePressRef.current = false;
    setIsPending(true);
    setResult(null);
    setReplaceFailure(null);
  }

  function endCall() {
    inFlightRef.current = false;
    setIsPending(false);
  }

  async function add(): Promise<void> {
    if (!isOnline || inFlightRef.current) return;
    startCall();
    const answer = await callCaseAction(() => runAdd(kind, id));
    endCall();
    if (wasHiddenSincePressRef.current) return;

    if (answer.ok && answer.status === HOME_DB_STATUS.limitReached && answer.entries !== null) {
      replaceDialog.open(answer.entries);
      return;
    }
    setResult(answer);
  }

  async function replace(replacedId: string): Promise<void> {
    if (!isOnline || inFlightRef.current) return;
    startCall();
    const answer = await callCaseAction(() => runReplace({ kind, id, replacedId }));
    endCall();
    if (wasHiddenSincePressRef.current) return;

    if (!answer.ok) {
      setReplaceFailure(answer.reason);
      return;
    }
    // Closed before the message renders: nothing outside an open modal can take focus.
    replaceDialog.closeAfterAnswer();
    setResult(answer);
  }

  return { isPending, result, add, replace, replaceFailure, connectionStatus, isOnline };
}
