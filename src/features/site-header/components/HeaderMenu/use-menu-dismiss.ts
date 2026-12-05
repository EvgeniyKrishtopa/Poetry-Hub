import { useEffect, type RefObject } from "react";

export interface MenuDismissOptions {
  readonly open: boolean;
  /** The whole header: a press inside it does not dismiss. */
  readonly headerRef: RefObject<HTMLElement | null>;
  /** Closes the menu after a press outside the header. */
  readonly onOutsidePress: () => void;
  /** Closes the menu and returns focus to the menu button. */
  readonly onEscape: () => void;
}

const ESCAPE_KEY = "Escape";
const OPEN_DIALOG_SELECTOR = "dialog[open]";

/** Escape and outside presses close the open menu; both leave an open dialog to answer for itself. */
export function useMenuDismiss({ open, headerRef, onOutsidePress, onEscape }: MenuDismissOptions): void {
  useEffect(() => {
    if (!open) return;

    // Only from the header or from no element: Escape elsewhere (a dialog, a keyboard drag) has its own meaning.
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== ESCAPE_KEY) return;
      const target = event.target;
      if (!(target instanceof Node)) return;
      const onNoElement = target === document.body;
      const inHeader = headerRef.current?.contains(target) === true;
      if (onNoElement || inHeader) onEscape();
    }

    // A press in a dialog must not close the menu: the dialog returns focus to the menu item that opened it.
    function handlePointerDown(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const inHeader = headerRef.current?.contains(target) === true;
      const inDialog = target.closest(OPEN_DIALOG_SELECTOR) !== null;
      if (!inHeader && !inDialog) onOutsidePress();
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown, { capture: true });
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown, { capture: true });
    };
  }, [open, headerRef, onOutsidePress, onEscape]);
}
