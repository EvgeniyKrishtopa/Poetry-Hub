import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { THEME_ATTRIBUTE } from "@/shared/config/theme";

import { ThemeScript } from "../../components/ThemeScript/ThemeScript";
import { buildThemeInitScript } from "../../model/build-theme-init-script";
import { THEME_STORAGE_KEY } from "../../model/theme.constants";

function runScript(): void {
  // As the browser does with the inline script: evaluate its source.
  const run = new Function(buildThemeInitScript());
  run();
}

const appliedTheme = () => document.documentElement.getAttribute(THEME_ATTRIBUTE);

// implements FR-9 of ui-polish-and-theme-switcher
describe("theme head script", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
    document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  });

  it.each(["light", "dark"])("applies a stored %s choice", (theme) => {
    localStorage.setItem(THEME_STORAGE_KEY, theme);

    runScript();

    expect(appliedTheme()).toBe(theme);
  });

  it.each([null, "abc", "system"])("leaves the device theme with %s stored", (stored) => {
    if (stored !== null) localStorage.setItem(THEME_STORAGE_KEY, stored);

    runScript();

    expect(appliedTheme()).toBeNull();
  });

  it("does nothing when the browser refuses storage", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("refused");
    });

    expect(runScript).not.toThrow();
    expect(appliedTheme()).toBeNull();
  });

  it("is what ThemeScript puts in the page, unescaped", () => {
    const html = renderToStaticMarkup(<ThemeScript />);

    expect(html).toBe(`<script>${buildThemeInitScript()}</script>`);
  });
});
