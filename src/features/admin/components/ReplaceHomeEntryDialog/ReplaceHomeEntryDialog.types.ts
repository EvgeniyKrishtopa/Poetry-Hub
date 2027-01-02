import type { RefObject } from "react";

import type { ConnectionStatus } from "@/shared/lib/network/use-connection-status";

import type { HomeEntry, HomeEntryKind, HomeFailureReason } from "../../model/home-entry.types";

export interface ReplaceHomeEntryDialogProps {
  readonly dialogRef: RefObject<HTMLDialogElement | null>;
  readonly kind: HomeEntryKind;
  /** The chosen entries of that kind, in the order the home page has them. */
  readonly entries: readonly HomeEntry[];
  readonly isPending: boolean;
  readonly connectionStatus: ConnectionStatus;
  readonly failure: HomeFailureReason | null;
  readonly onConfirm: (replacedId: string) => void;
  /** Runs after the dialog closes, whatever closed it. */
  readonly onClose: () => void;
}
