import type { HomeEntry } from "../model/home-entry.types";

export interface ReplaceDialog {
  /** What the dialog offers to replace; null until it is opened for the first time, so a page holds no dialog before. */
  readonly entries: readonly HomeEntry[] | null;
  readonly open: (entries: readonly HomeEntry[]) => void;
  /** Closes without giving focus to the opener: the message of the answer takes it. */
  readonly closeAfterAnswer: () => void;
  /** The dialog's `onClose`. */
  readonly handleClosed: () => void;
}
