"use client";

import { Suspense, useId, useRef, useState, type MouseEvent, type ReactElement } from "react";

import { HeaderMenuContext } from "@/shared/lib/header-menu/header-menu-context";

import { MENU_BUTTON_LABEL } from "../../model/site-header-messages";
import { CloseOnPathChange } from "./CloseOnPathChange";
import styles from "./HeaderMenu.module.css";
import type { HeaderMenuProps } from "./HeaderMenu.types";
import { isLinkActivation } from "./is-link-activation";
import { useMenuDismiss } from "./use-menu-dismiss";

const COLUMN_CLASS = "mx-auto w-full max-w-4xl px-page-x";

/**
 * The header row, its navigation (a row on wide screens, a panel behind the menu button on narrow ones) and the
 * place under the row for a failure message.
 */
export function HeaderMenu({ wordmark, children }: HeaderMenuProps): ReactElement {
  const [open, setOpen] = useState(false);
  const [errorSlot, setErrorSlot] = useState<HTMLDivElement | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const navId = useId();

  function toggle() {
    setOpen((wasOpen) => !wasOpen);
  }

  function close() {
    setOpen(false);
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
        <nav id={navId} data-open={open} className={styles.nav}>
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
