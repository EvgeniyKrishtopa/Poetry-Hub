// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const stylesheet = readFileSync("src/features/theme/components/ThemeSelect/ThemeSelect.module.css", "utf8");
const NARROW_ROW_QUERY = "@media (min-width: 40em) and (max-width: 63.99em)";

// implements FR-8 of ui-polish-and-theme-switcher: the row itself is checked in a browser
describe("theme control sizes", () => {
  const narrowRow = stylesheet.slice(stylesheet.indexOf(NARROW_ROW_QUERY));

  it("is 40px high", () => {
    expect(stylesheet).toContain("min-height: 2.5rem");
  });

  it("shows no choice text in the narrow header row, and keeps the list's texts coloured", () => {
    expect(stylesheet).toContain(NARROW_ROW_QUERY);
    expect(narrowRow).toMatch(/\.select\s*{[^}]*width:\s*3\.5rem;[^}]*color:\s*transparent/);
    expect(stylesheet).toMatch(/\.select > option\s*{[^}]*color:\s*var\(--color-foreground\)/);
  });
});
