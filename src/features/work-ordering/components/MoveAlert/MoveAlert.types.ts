import type { MoveAlertReason } from "../../model/work-ordering.types";

export interface MoveAlertProps {
  /** Why the last move was refused, `null` when there is nothing to say. */
  readonly reason: MoveAlertReason | null;
}
