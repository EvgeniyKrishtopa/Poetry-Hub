import { Alert } from "@/shared/ui";

import { MOVE_FAILURE_MESSAGES } from "../../model/work-ordering-messages";

import type { MoveAlertProps } from "./MoveAlert.types";

/**
 * Why the last move was refused. `useFocusRepair` finds it by `data-move-alert` and gives it focus, so it is focusable
 * by script only, and it has to stand inside the root of that hook.
 */
export function MoveAlert({ reason }: MoveAlertProps) {
  if (reason === null) return null;

  return (
    <div data-move-alert tabIndex={-1}>
      <Alert tone="danger">{MOVE_FAILURE_MESSAGES[reason]}</Alert>
    </div>
  );
}
