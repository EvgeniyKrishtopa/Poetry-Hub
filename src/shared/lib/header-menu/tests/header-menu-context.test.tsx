import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { HeaderMenuContext, useHeaderMenu, type HeaderMenuControls } from "../header-menu-context";

describe("useHeaderMenu", () => {
  // implements FR-3 of responsive-header-and-layout-polish
  it("offers controls that do nothing and no slot outside a menu", () => {
    const { result } = renderHook(() => useHeaderMenu());

    expect(result.current.errorSlot).toBeNull();
    expect(() => result.current.closeMenu()).not.toThrow();
  });

  // implements FR-3 of responsive-header-and-layout-polish
  it("returns the surrounding menu's controls", () => {
    const controls: HeaderMenuControls = { closeMenu: vi.fn(), errorSlot: document.createElement("div") };
    const wrapper = ({ children }: { children: ReactNode }) => (
      <HeaderMenuContext value={controls}>{children}</HeaderMenuContext>
    );

    const { result } = renderHook(() => useHeaderMenu(), { wrapper });

    expect(result.current).toBe(controls);
  });
});
