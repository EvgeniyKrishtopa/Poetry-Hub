"use client";

import { Suspense, useId, useRef, useState, type MouseEvent, type ReactElement, type TransitionEvent } from "react";

import { HeaderMenuContext } from "@/shared/lib/header-menu/header-menu-context";

import { MENU_BUTTON_LABEL } from "../../model/site-header-messages";
import { CloseOnPathChange } from "./CloseOnPathChange";
import styles from "./HeaderMenu.module.css";
import type { HeaderMenuProps } from "./HeaderMenu.types";
import { isLinkActivation } from "./is-link-activation";
import { useMenuDismiss } from "./use-menu-dismiss";

const COLUMN_CLASS = "mx-auto w-full max-w-4xl px-page-x";
const MENU_PHASE = { closed: "closed", open: "open", closing: "closing" } as const;
type MenuPhase = (typeof MENU_PHASE)[keyof typeof MENU_PHASE];
/** The property whose transition ends last when the menu closes. */
const LAST_CLOSING_PROPERTY = "visibility";

/** A menu that is not open stays as it is: only an open one has a closing movement ahead. */
function closingPhase(phase: MenuPhase): MenuPhase {
  return phase === MENU_PHASE.open ? MENU_PHASE.closing : phase;
}

/**
 * The header row, its navigation (a row on wide screens, a panel behind the menu button on narrow ones) and the
 * place under the row for a failure message.
 */
export function HeaderMenu({ wordmark, children }: HeaderMenuProps): ReactElement {
  const [phase, setPhase] = useState<MenuPhase>(MENU_PHASE.closed);
  const [errorSlot, setErrorSlot] = useState<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const navId = useId();

  const open = phase === MENU_PHASE.open;

  function toggle() {
    setPhase((current) => (current === MENU_PHASE.open ? MENU_PHASE.closing : MENU_PHASE.open));
  }

  function close() {
    setPhase(closingPhase);
  }

  // The items' own transitions bubble up here; only the nav's last one ends the closing.
  function handleNavTransitionEnd(event: TransitionEvent<HTMLElement>) {
    const ofNav = event.target === event.currentTarget;
    if (!ofNav || event.propertyName !== LAST_CLOSING_PROPERTY) return;
    setPhase((current) => (current === MENU_PHASE.closing ? MENU_PHASE.closed : current));
  }

  function closeAndFocusButton() {
    close();
    buttonRef.current?.focus();
  }

  // A link the leave guard blocks is stopped in the capture phase and never gets here, so the menu stays open.
  function handleRowClick(event: MouseEvent<HTMLElement>) {
    if (isLinkActivation(event)) close();
  }

  useMenuDismiss({ open, headerRef, onOutsidePress: close, onEscape: closeAndFocusButton });

  // The stylesheet animates only a menu in use, so resizing the window never replays a closing.
  const moving = phase !== MENU_PHASE.closed;
  const controls = { closeMenu: closeAndFocusButton, errorSlot };

  return (
    <header ref={headerRef} className={styles.header}>
      {/* The row holds every link of the header: the wordmark too, which on `/` changes no pathname. */}
      <div onClick={handleRowClick} className={`${COLUMN_CLASS} ${styles.row}`}>
        {wordmark}
        <button
          ref={buttonRef}
          type="button"
          aria-label={MENU_BUTTON_LABEL}
          aria-expanded={open}
          aria-controls={navId}
          onClick={toggle}
          className={styles.menuButton}
        >
          {/* Two bars the stylesheet turns into a cross while the menu is open. */}
          <span aria-hidden="true" className={styles.bars}>
            <span />
            <span />
          </span>
        </button>
        <nav
          id={navId}
          data-open={open}
          data-moving={moving}
          onTransitionEnd={handleNavTransitionEnd}
          className={styles.nav}
        >
          <HeaderMenuContext value={controls}>{children}</HeaderMenuContext>
        </nav>
      </div>
      <div ref={setErrorSlot} className={`${COLUMN_CLASS} ${styles.errorSlot}`} />
      {/* The pathname is unknown while a route with dynamic params is prerendered, so its reader has its own boundary. */}
      <Suspense fallback={null}>
        <CloseOnPathChange onPathChange={close} />
      </Suspense>
    </header>
  );
}
