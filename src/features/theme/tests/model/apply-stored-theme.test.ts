import { afterEach, describe, expect, it, vi } from "vitest";

import { THEME_ATTRIBUTE } from "@/shared/config/theme";

import { applyStoredTheme } from "../../model/apply-stored-theme";
import { THEME_STORAGE_KEY } from "../../model/theme.constants";

const appliedTheme = () => document.documentElement.getAttribute(THEME_ATTRIBUTE);

// implements FR-9 of ui-polish-and-theme-switcher
describe("applyStoredTheme", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  });

  it.each(["light", "dark"])("applies a stored %s choice", (theme) => {
    localStorage.setItem(THEME_STORAGE_KEY, theme);

    applyStoredTheme();

    expect(appliedTheme()).toBe(theme);
  });

  it("leaves the device theme with a junk value stored", () => {
    localStorage.setItem(THEME_STORAGE_KEY, "abc");

    applyStoredTheme();

    expect(appliedTheme()).toBeNull();
  });

  it("does nothing when the browser refuses storage", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("refused");
    });

    expect(applyStoredTheme).not.toThrow();
    expect(appliedTheme()).toBeNull();
  });
});
