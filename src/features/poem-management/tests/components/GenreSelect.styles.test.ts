// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const STYLESHEET = "src/features/poem-management/components/PoemForm/GenreSelect.module.css";

const css = readFileSync(STYLESHEET, "utf8");

describe("GenreSelect styles", () => {
  it("restyles the open list only where base-select is supported, so other browsers keep the system list", () => {
    const [beforeSupports] = css.split("@supports (appearance: base-select)");

    expect(beforeSupports).not.toMatch(/\{/);
    expect(css).toMatch(/\.select::picker\(select\)\s*{\s*appearance:\s*base-select/);
  });

  it("scrolls a list that is too long for the screen", () => {
    expect(css).toMatch(/max-height:\s*min\(20rem, 50dvh\)/);
    expect(css).toMatch(/overflow-y:\s*auto/);
  });
});
