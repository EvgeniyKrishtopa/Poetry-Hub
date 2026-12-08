// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const STYLESHEET_PATH = "src/features/cookie-consent/components/CookieSettingsButton/CookieSettingsButton.module.css";

const stylesheet = readFileSync(STYLESHEET_PATH, "utf8");
const [base, twoColumns, oneRow] = stylesheet.split(/(?=@media )/);

// implements FR-3 of responsive-header-and-layout-polish: the widths themselves are checked in a browser
describe("cookie settings failed-save alert", () => {
  it("takes a full row under the footer's items", () => {
    expect(base).toMatch(/\.alertRow\s*{[^}]*flex-basis:\s*100%/);
    expect(base).toMatch(/\.alert\s*{[^}]*width:\s*100%/);
  });

  it("is as wide as the two columns, adding no width of its own to them", () => {
    expect(twoColumns).toContain("@media (min-width: 26.25em)");
    expect(twoColumns).toMatch(/grid-column:\s*span 2;\s*width:\s*0;\s*min-width:\s*100%/);
  });

  it("is capped at the right edge only in the one-row footer", () => {
    expect(oneRow).toContain("@media (min-width: 56.25em)");
    expect(oneRow).toMatch(/\.alertRow\s*{[^}]*justify-content:\s*flex-end;\s*width:\s*auto/);
    expect(oneRow).toMatch(/\.alert\s*{[^}]*max-width:\s*23\.75rem/);
  });
});
