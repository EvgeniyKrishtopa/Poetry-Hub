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

const COMMENT = /\/\*[\s\S]*?\*\//g;
const HOVER_QUERY = "@media (hover: hover) {";
const HOVER_MOTION_QUERY = "@media (hover: hover) and (prefers-reduced-motion: no-preference) {";
const FOCUS_MOTION_QUERY = "@media (prefers-reduced-motion: no-preference) {";
const ITEM_HOVER_SELECTORS = [".list > li > a:hover", ".list > li > button:enabled:hover"];
const ITEM_FOCUS_SELECTORS = [".list > li > a:focus-visible", ".list > li > button:enabled:focus-visible"];
/** Properties that would change the size or the place of an item or its neighbours. */
const LAYOUT_PROPERTIES =
  /(?:^|[\s;])(?:font-weight|font-size|letter-spacing|margin[\w-]*|padding[\w-]*|width|height|border[\w-]*|display|transform|translate|scale)\s*:/;

/** What lies between the braces of the first block that starts with `opening`, braces balanced. */
function blockBody(css: string, opening: string): string {
  const start = css.indexOf(opening);
  if (start === -1) throw new Error(`${STYLESHEET_PATH}: no block ${opening}`);
  const bodyStart = start + opening.length;
  let depth = 1;
  for (let index = bodyStart; index < css.length; index += 1) {
    if (css[index] === "{") depth += 1;
    if (css[index] === "}") depth -= 1;
    if (depth === 0) return css.slice(bodyStart, index);
  }
  throw new Error(`${STYLESHEET_PATH}: block ${opening} is not closed`);
}

function withoutBlock(css: string, opening: string): string {
  return css.replace(`${opening}${blockBody(css, opening)}}`, "");
}

/** The declarations of every rule in `css` whose comma-separated selector list holds `selector`. */
function declarationsFor(css: string, selector: string): string {
  const rules = [...css.replace(COMMENT, "").matchAll(/([^{}]+){([^{}]*)}/g)];
  const matching = rules.filter(([, selectors]) => selectors.split(",").some((one) => one.trim() === selector));
  return matching.map(([, , declarations]) => declarations).join("\n");
}

const hoverBlock = blockBody(stylesheet, HOVER_QUERY);
const hoverMotionBlock = blockBody(stylesheet, HOVER_MOTION_QUERY);
const focusMotionBlock = blockBody(stylesheet, FOCUS_MOTION_QUERY);
const outsideMotionQueries = [HOVER_MOTION_QUERY, FOCUS_MOTION_QUERY].reduce(withoutBlock, stylesheet);
/** Everything the hover media queries do not hold. */
const outsideHoverQueries = [HOVER_QUERY, HOVER_MOTION_QUERY].reduce(withoutBlock, stylesheet);

// implements FR-6 of vintage-design-upgrade (interaction-styling)
describe("footer item hover", () => {
  it("takes the bolder look on hover only inside the hover media query, so a tap does nothing", () => {
    for (const selector of ITEM_HOVER_SELECTORS) {
      expect(hoverBlock).toContain(selector);
      expect(outsideHoverQueries).not.toContain(selector);
      expect(declarationsFor(hoverBlock, selector)).toMatch(/text-shadow:[^;]*currentColor/);
    }
  });

  it("gives keyboard focus the accent colour and the bolder look outside the hover query", () => {
    for (const selector of ITEM_FOCUS_SELECTORS) {
      expect(declarationsFor(outsideHoverQueries, selector)).toMatch(/color:\s*var\(--color-accent\)/);
      expect(declarationsFor(outsideHoverQueries, selector)).toMatch(/text-shadow:[^;]*currentColor/);
    }
  });

  it("sways links and buttons once, on hover and on focus, over about half a second", () => {
    const sway = /animation:\s*sway 0\.55s ease-in-out/;

    for (const selector of ITEM_HOVER_SELECTORS) expect(declarationsFor(hoverMotionBlock, selector)).toMatch(sway);
    for (const selector of ITEM_FOCUS_SELECTORS) expect(declarationsFor(focusMotionBlock, selector)).toMatch(sway);
  });

  it("lets a link rotate by making it an inline block at rest", () => {
    expect(declarationsFor(stylesheet, ".list > li > a")).toMatch(/display:\s*inline-block/);
  });

  it("reaches only the items themselves, never the buttons of the contact dialog inside a list item", () => {
    const selectors = [...stylesheet.replace(COMMENT, "").matchAll(/([^{}]+){/g)].flatMap(([, list]) => list.split(","));
    const itemSelectors = selectors.map((one) => one.trim()).filter((one) => one.includes(":hover") || one.includes(":focus-visible"));

    expect(itemSelectors.length).toBeGreaterThan(0);
    for (const selector of itemSelectors) expect(selector).toMatch(/^\.list > li > (?:a|button:enabled):/);
  });

  it("leaves a disabled item still", () => {
    expect(stylesheet).not.toMatch(/button:(?:hover|focus-visible)/);
  });
});

// implements NFR-3 of vintage-design-upgrade (interaction-styling)
describe("footer item hover under reduced motion", () => {
  it("animates nothing outside the no-preference queries, so only colour and look change", () => {
    expect(outsideMotionQueries).not.toMatch(/animation:\s*sway/);
    expect(blockBody(stylesheet, "@keyframes sway {")).not.toMatch(/transform/);
  });
});

// implements NFR-4 of vintage-design-upgrade (interaction-styling)
describe("footer item hover keeps the layout", () => {
  it("changes no size, margin, padding or weight on hover or focus", () => {
    for (const selector of [...ITEM_HOVER_SELECTORS, ...ITEM_FOCUS_SELECTORS]) {
      const declarations = [hoverBlock, outsideHoverQueries, hoverMotionBlock, focusMotionBlock]
        .map((css) => declarationsFor(css, selector))
        .join("\n");

      expect(declarations).not.toBe("");
      expect(declarations).not.toMatch(LAYOUT_PROPERTIES);
    }
  });
});
