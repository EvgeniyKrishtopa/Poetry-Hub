// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const STYLESHEET_PATH = "src/features/site-footer/components/SiteFooter/SiteFooter.module.css";
const BESIDE_QUERY = "@media (min-width: 600px)";
const TWO_COLUMN_QUERY = "@media (min-width: 26.25em)";
const ONE_ROW_QUERY = "@media (min-width: 56.25em)";

const stylesheet = readFileSync(STYLESHEET_PATH, "utf8");

/** The rules of one media block, or of the part before the first one. */
function block(query: string | null): string {
  const [base, ...queries] = stylesheet.split(/(?=@media )/);
  if (query === null) return base;
  const found = queries.find((css) => css.startsWith(query));
  if (!found) throw new Error(`${STYLESHEET_PATH}: no block ${query}`);
  return found;
}

/** The declarations of the first rule for `selector` in `css`. */
function ruleBody(css: string, selector: string): string {
  const escaped = selector.replaceAll(".", "\\.");
  const rule = new RegExp(`${escaped}\\s*{([^}]*)}`);
  const match = css.match(rule);
  if (!match) throw new Error(`${STYLESHEET_PATH}: no rule for ${selector}`);
  return match[1];
}

// implements FR-3 of responsive-header-and-layout-polish: the layout itself is checked in a browser
describe("site footer layout", () => {
  it("stacks the items in one column below the two-column width", () => {
    const list = ruleBody(block(null), ".list");

    expect(list).toMatch(/display:\s*flex/);
    expect(list).toMatch(/flex-direction:\s*column/);
    expect(list).toMatch(/align-items:\s*flex-start/);
    expect(list).toMatch(/gap:\s*0\.5rem 1rem/);
  });

  it("sets two columns with 16 px rows from 420 px", () => {
    const list = ruleBody(block(TWO_COLUMN_QUERY), ".list");

    expect(list).toMatch(/display:\s*grid/);
    expect(list).toMatch(/grid-template-columns:\s*repeat\(2, max-content\)/);
    expect(list).toMatch(/row-gap:\s*1rem/);
  });

  it("sets one right-aligned wrapping row from 900 px", () => {
    const list = ruleBody(block(ONE_ROW_QUERY), ".list");

    expect(list).toMatch(/display:\s*flex/);
    expect(list).toMatch(/flex-direction:\s*row/);
    expect(list).toMatch(/flex-wrap:\s*wrap/);
    expect(list).toMatch(/justify-content:\s*flex-end/);
    expect(list).toMatch(/row-gap:\s*0\.5rem/);
    // The later block wins over the two columns, so the order in the file is part of the rule.
    expect(stylesheet.indexOf(ONE_ROW_QUERY)).toBeGreaterThan(stylesheet.indexOf(TWO_COLUMN_QUERY));
  });

  it("puts the notice and the navigation at the two ends once they stand side by side", () => {
    expect(ruleBody(block(BESIDE_QUERY), ".column")).toMatch(/justify-content:\s*space-between/);
  });

  it("lets the navigation drop under the notice when they do not fit, only below the one-row footer", () => {
    expect(ruleBody(block(BESIDE_QUERY), ".column")).toMatch(/flex-wrap:\s*wrap/);
    expect(ruleBody(block(ONE_ROW_QUERY), ".column")).toMatch(/flex-wrap:\s*nowrap/);
    // The later block wins, so the order in the file is part of the rule.
    expect(stylesheet.indexOf(ONE_ROW_QUERY)).toBeGreaterThan(stylesheet.indexOf(BESIDE_QUERY));
  });
});
