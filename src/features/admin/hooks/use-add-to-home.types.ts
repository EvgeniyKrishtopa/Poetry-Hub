import type { ConnectionStatus } from "@/shared/lib/network/use-connection-status";

import type {
  HomeActionResult,
  HomeAddStatus,
  HomeFailureReason,
  HomeReplaceStatus,
} from "../model/home-entry.types";

export interface UseAddToHomeResult {
  /** An add or a replacement is running. */
  readonly isPending: boolean;
  /** The last answer of this visit, shown above the button; null before the first press and after the page was left. */
  readonly result: HomeActionResult<HomeAddStatus | HomeReplaceStatus> | null;
  /**
   * Adds the entry, or opens the replacement dialog when the list is full. Does nothing while the connection is lost or
   * slow, or while a call runs: the first call's answer is the one shown.
   */
  readonly add: () => Promise<void>;
  /** Puts the entry in the place of a chosen one; ignored like `add`. */
  readonly replace: (replacedId: string) => Promise<void>;
  /** Why the last replacement never reached the database's answer: the dialog stays open and shows it. */
  readonly replaceFailure: HomeFailureReason | null;
  /** The connection the control reads: the notice shows when it is not online, and both calls are ignored. */
  readonly connectionStatus: ConnectionStatus;
  readonly isOnline: boolean;
}
