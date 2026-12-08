"use client";

import { createContext, useContext } from "react";

/**
 * What the header's menu offers a control another feature puts inside it (the sign-out button), so neither
 * feature imports the other (responsive-header-and-layout-polish design D3).
 */
export interface HeaderMenuControls {
  readonly closeMenu: () => void;
  /** The element under the header row for a message that must outlive the menu; `null` until it exists. */
  readonly errorSlot: HTMLElement | null;
}

export const HeaderMenuContext = createContext<HeaderMenuControls | null>(null);

const NO_MENU: HeaderMenuControls = { closeMenu: () => {}, errorSlot: null };

/** The surrounding menu's controls; outside a menu, controls that do nothing and offer no slot. */
export function useHeaderMenu(): HeaderMenuControls {
  const controls = useContext(HeaderMenuContext);
  if (controls === null) return NO_MENU;
  return controls;
}
