// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const STYLESHEET = "src/features/poem-management/components/PoemForm/GenreSelect.module.css";

const css = readFileSync(STYLESHEET, "utf8");

describe("GenreSelect styles", () => {
  it("restyles the open list only where base-select is supported, so other browsers keep the system list", () => {
    const [beforeSupports, fromSupports] = css.split("@supports (appearance: base-select)");
    const [, afterSupports] = fromSupports.split("\n}\n");

    expect(beforeSupports).not.toMatch(/\{/);
    expect(afterSupports).not.toMatch(/\.select/);
    expect(css).toMatch(/\.select::picker\(select\)\s*{\s*appearance:\s*base-select/);
  });

  it("keeps a focus ring on the option the keyboard is on", () => {
    expect(css).toMatch(/\.select option:focus-visible\s*{\s*outline:\s*2px solid var\(--color-accent\)/);
    expect(css).not.toMatch(/outline:\s*none/);
  });

  it("scrolls a list that is too long for the screen", () => {
    expect(css).toMatch(/max-height:\s*min\(20rem, 50dvh\)/);
    expect(css).toMatch(/overflow-y:\s*auto/);
  });
});
