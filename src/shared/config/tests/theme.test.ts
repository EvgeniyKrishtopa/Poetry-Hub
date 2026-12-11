import { afterEach, describe, expect, it } from "vitest";

import { THEME_ATTRIBUTE, readDocumentTheme } from "../theme";

// implements FR-9 of ui-polish-and-theme-switcher
describe("readDocumentTheme", () => {
  afterEach(() => {
    document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  });

  it.each(["light", "dark"])("reads the chosen %s theme", (theme) => {
    document.documentElement.setAttribute(THEME_ATTRIBUTE, theme);

    expect(readDocumentTheme()).toBe(theme);
  });

  it("is null while the page follows the device", () => {
    expect(readDocumentTheme()).toBeNull();
  });

  it("ignores an unknown value", () => {
    document.documentElement.setAttribute(THEME_ATTRIBUTE, "abc");

    expect(readDocumentTheme()).toBeNull();
  });
});
