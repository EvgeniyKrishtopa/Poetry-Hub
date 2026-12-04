import type { RefObject } from "react";

export interface MenuDismissOptions {
  readonly open: boolean;
  /** The whole header: a press inside it does not dismiss. */
  readonly headerRef: RefObject<HTMLElement | null>;
  /** Closes the menu after a press outside the header. */
  readonly onOutsidePress: () => void;
  /** Closes the menu and returns focus to the menu button. */
  readonly onEscape: () => void;
}

/** Escape and outside presses close the open menu; both leave an open dialog to answer for itself. */
export function useMenuDismiss(options: MenuDismissOptions): void {
  void options;
  throw new Error("not implemented");
}
