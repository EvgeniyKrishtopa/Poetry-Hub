// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const STYLESHEET_PATH = "src/features/cookie-consent/components/CookieConsentPanel/CookieConsentPanel.module.css";
const ROW_LAYOUT_QUERY = "@media (min-width: 47.5em) {\n  .layout";

const stylesheet = readFileSync(STYLESHEET_PATH, "utf8");
const rowLayoutStart = stylesheet.indexOf(ROW_LAYOUT_QUERY);
const stackedStyles = stylesheet.slice(0, rowLayoutStart);
const rowStyles = stylesheet.slice(rowLayoutStart);

/** The declarations of the first rule for `selector` in `css`. */
function ruleBody(css: string, selector: string): string {
  const escaped = selector.replaceAll(".", "\\.");
  const rule = new RegExp(`${escaped}\\s*{([^}]*)}`);
  const match = css.match(rule);
  if (!match) throw new Error(`${STYLESHEET_PATH}: no rule for ${selector}`);
  return match[1];
}

// implements FR-5 of responsive-header-and-layout-polish
describe("cookie panel answers", () => {
  it("stacks them below the row layout in one column as wide as the longer label, at the left edge", () => {
    const grid = ruleBody(stackedStyles, ".buttons");

    expect(rowLayoutStart).toBeGreaterThan(0);
    expect(grid).toMatch(/display:\s*grid/);
    expect(grid).toMatch(/grid-template-columns:\s*max-content/);
    expect(grid).toMatch(/justify-content:\s*start/);
    expect(ruleBody(stackedStyles, ".buttons .answer")).toMatch(/width:\s*100%/);
  });

  it("makes each answer as wide as its own label in the row layout, against the right edge", () => {
    expect(ruleBody(rowStyles, ".buttons")).toMatch(/display:\s*flex/);
    expect(ruleBody(rowStyles, ".buttons")).toMatch(/flex-wrap:\s*wrap/);
    expect(ruleBody(rowStyles, ".buttons")).toMatch(/justify-content:\s*flex-end/);
    expect(ruleBody(rowStyles, ".buttons .answer")).toMatch(/width:\s*fit-content/);
  });
});
