// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const STYLESHEET = "src/features/poems/components/PoemAuthorLine/PoemAuthorLine.module.css";

const css = readFileSync(STYLESHEET, "utf8");

/** The declarations of the first rule whose selector is exactly `selector`. */
function declarationsOf(selector: string): string {
  const escaped = selector.replace(/[.:()]/g, "\\$&");
  const match = new RegExp(`(?:^|\\n)${escaped}\\s*{([^}]*)}`).exec(css);
  if (match === null) throw new Error(`no rule for ${selector}`);
  return match[1];
}

describe("PoemAuthorLine styles (the mockup's values, ui-plan.md)", () => {
  // implements FR-4 of web-vitals-and-search-visibility
  it("is accent-coloured with no underline, and turns title-hover with a 4 px offset underline on hover", () => {
    expect(declarationsOf(".link")).toMatch(/color:\s*var\(--color-accent\)/);
    expect(declarationsOf(".link")).toMatch(/text-decoration:\s*none/);
    const hover = declarationsOf(".link:hover");
    expect(hover).toMatch(/color:\s*var\(--color-title-hover\)/);
    expect(hover).toMatch(/text-decoration:\s*underline/);
    expect(hover).toMatch(/text-underline-offset:\s*4px/);
  });

  // implements FR-4 of web-vitals-and-search-visibility
  it("fades the colour over 0.2 s and drops the fade under reduced motion", () => {
    expect(declarationsOf(".link")).toMatch(/transition:\s*color 0\.2s/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)\s*{\s*\.link\s*{\s*transition:\s*none/);
  });

  // implements FR-4 of web-vitals-and-search-visibility
  it("marks keyboard focus with a 2 px accent outline at offset 3 px and keeps the accent colour", () => {
    const focus = declarationsOf(".link:focus-visible");
    expect(focus).toMatch(/outline:\s*2px solid var\(--color-accent\)/);
    expect(focus).toMatch(/outline-offset:\s*3px/);
    expect(focus).toMatch(/border-radius:\s*2px/);
    expect(focus).not.toMatch(/color:\s*var\(--color-title-hover\)/);
  });
});
