"use client";

import { useRouter } from "next/navigation";
import { useOptimistic, useRef, useState, useTransition } from "react";

import { SIGN_IN_PATH } from "@/shared/config/account-paths";
import { reportRejectedCall } from "@/shared/lib/error-reporting/report-rejected-call";
import { useSessionExpiredNotice } from "@/shared/lib/one-time-notice/session-expired-notice.store";

import { moveCollectionAction } from "../actions/move-collection.actions";
import { movePoemAction } from "../actions/move-poem.actions";
import { arrangeDrop } from "../model/arrange-drop";
import { MOVE_FAILURE_REASON } from "../model/work-ordering.constants";
import type { Arrangement, Drop, FocusTarget, MoveFailureReason, MoveResult } from "../model/work-ordering.types";

/** Why a refused move keeps the author on the page; an expired session sends them to sign in instead. */
type MoveAlertReason = Exclude<MoveFailureReason, typeof MOVE_FAILURE_REASON.unauthenticated>;

interface UseMoveSubmitOptions {
  /** The stored arrangement: the board starts from it and returns to it after a refusal. */
  readonly arrangement: Arrangement;
  /** Called once per answer: the drop's own target after a stored move, the alert after a refused one (FR-6, FR-7). */
  readonly queueFocus: (target: FocusTarget) => void;
}

interface UseMoveSubmit {
  /** The dropped place while the move is sending, the stored arrangement otherwise (design D4). */
  readonly arrangement: Arrangement;
  readonly isPending: boolean;
  readonly alertReason: MoveAlertReason | null;
  /** Sends one drop; `focusTarget` takes focus once it is stored. */
  readonly submitMove: (drop: Drop, focusTarget: FocusTarget) => void;
}

const FAILED: MoveResult = { ok: false, reason: MOVE_FAILURE_REASON.failed };

async function send(drop: Drop): Promise<MoveResult> {
  try {
    const answer =
      drop.kind === "poem"
        ? await movePoemAction({ poemId: drop.poemId, from: drop.from, to: drop.to, toIndex: drop.toIndex })
        : await moveCollectionAction({ collectionId: drop.collectionId, toIndex: drop.toIndex });
    // No data at all: a rejected input or a server error the action client already logged and masked.
    return answer.data ?? FAILED;
  } catch (error) {
    // A thrown call (network drop) is a failed move, never the page's error screen. The line holds the error's type
    // only (NFR-7).
    reportRejectedCall("[work-ordering] move call rejected", error);
    return FAILED;
  }
}

/**
 * The transition, the action call and its answer (design D4): the dropped place shows at once through
 * `useOptimistic`; when the transition ends React shows the props again, which a stored or stale move already
 * refreshed and a refused one left unchanged, so the item returns by itself (FR-6). One move is in flight at a time.
 */
export function useMoveSubmit({ arrangement, queueFocus }: UseMoveSubmitOptions): UseMoveSubmit {
  const router = useRouter();
  const [optimistic, applyOptimistic] = useOptimistic(arrangement, arrangeDrop);
  const [isPending, startTransition] = useTransition();
  const [alertReason, setAlertReason] = useState<MoveAlertReason | null>(null);
  // Set synchronously: a second drop can arrive before the pending state disables the handles.
  const sendingRef = useRef(false);

  // State set after an `await` leaves the transition, so each outcome sets its own in a transition (state-management).
  function handleMoveResult(result: MoveResult, focusTarget: FocusTarget) {
    if (result.ok) {
      queueFocus(focusTarget);
      return;
    }
    if (result.reason === MOVE_FAILURE_REASON.unauthenticated) {
      useSessionExpiredNotice.getState().markSessionExpired();
      router.replace(SIGN_IN_PATH);
      // The header still shows the signed-in links until the server renders it again.
      router.refresh();
      return;
    }
    setAlertReason(result.reason);
    queueFocus({ kind: "alert" });
  }

  function submitMove(drop: Drop, focusTarget: FocusTarget) {
    if (sendingRef.current) return;
    sendingRef.current = true;
    setAlertReason(null);
    startTransition(async () => {
      applyOptimistic(drop);
      const result = await send(drop);
      startTransition(() => handleMoveResult(result, focusTarget));
      sendingRef.current = false;
    });
  }

  return { arrangement: optimistic, isPending, alertReason, submitMove };
}
