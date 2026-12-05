// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const STYLESHEET_PATH = "src/shared/ui/MarkdownText/MarkdownText.module.css";
const FONT_STYLE = /font-style:\s*([a-z]+)/;

const stylesheet = readFileSync(STYLESHEET_PATH, "utf8");

/** The font style set by the first rule for `selector`, or `undefined` when that rule sets none. */
function fontStyleOf(selector: string): string | undefined {
  const escapedSelector = selector.replaceAll(".", "\\.");
  const rule = new RegExp(`^${escapedSelector}\\s*{([^}]*)}`, "m");
  const match = stylesheet.match(rule);
  if (!match) throw new Error(`${STYLESHEET_PATH}: no rule for ${selector}`);
  const declaration = match[1].match(FONT_STYLE);
  return declaration?.[1];
}

// implements FR-7 of responsive-header-and-layout-polish
describe("poem text styles", () => {
  it("leaves the poem upright", () => {
    expect(fontStyleOf(".poem")).toBeUndefined();
  });

  it("sets emphasis in a poem in italic", () => {
    expect(fontStyleOf(".poem em")).toBe("italic");
  });

  it("sets the epigraph in italic by its own rule", () => {
    expect(fontStyleOf(".epigraph")).toBe("italic");
  });

  it("keeps emphasis inside the epigraph upright", () => {
    expect(fontStyleOf(".epigraph em")).toBe("normal");
  });

  it("declares the epigraph emphasis after the poem emphasis, so it wins at equal specificity", () => {
    const poemEmphasisAt = stylesheet.indexOf(".poem em");
    const epigraphEmphasisAt = stylesheet.indexOf(".epigraph em");

    expect(epigraphEmphasisAt).toBeGreaterThan(poemEmphasisAt);
  });
});
