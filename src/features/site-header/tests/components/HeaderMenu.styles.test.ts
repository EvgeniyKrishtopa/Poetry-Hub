// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const STYLESHEET_PATH = "src/features/site-header/components/HeaderMenu/HeaderMenu.module.css";
const ROW_QUERY = "@media (min-width: 40em)";

const stylesheet = readFileSync(STYLESHEET_PATH, "utf8");
const rowStart = stylesheet.indexOf(ROW_QUERY);
const panelStyles = stylesheet.slice(0, rowStart);
const rowStyles = stylesheet.slice(rowStart);

/** The declarations of the first rule whose selector ends with `selector` in `css`. */
function ruleBody(css: string, selector: string): string {
  const escaped = selector.replace(/[*.[\]()]/g, "\\$&");
  const rule = new RegExp(`${escaped}\\s*{([^}]*)}`);
  const match = css.match(rule);
  if (!match) throw new Error(`${STYLESHEET_PATH}: no rule for ${selector}`);
  return match[1];
}

// implements FR-1 of responsive-header-and-layout-polish: the layout itself is checked in a browser
describe("header sizes", () => {
  it("grows the header's padding and gaps from 12px to 16px", () => {
    expect(ruleBody(panelStyles, ".header")).toContain("--header-space: clamp(0.75rem, 0.6111rem + 0.6944vw, 1rem)");
  });

  it("sets the row's labels from 13px to 14px and the panel's at 16px, none wrapping", () => {
    expect(ruleBody(rowStyles, '.nav[data-open="true"]')).toContain(
      "font-size: clamp(0.8125rem, 0.7778rem + 0.1736vw, 0.875rem)",
    );
    expect(ruleBody(panelStyles, ".nav")).toMatch(/font-size:\s*1rem/);
    expect(ruleBody(panelStyles, ".nav > *")).toMatch(/white-space:\s*nowrap/);
  });
});

// implements FR-2 of responsive-header-and-layout-polish
describe("collapsed navigation", () => {
  it("hides the closed panel and its empty placeholder, with rows of at least 44px", () => {
    expect(rowStart).toBeGreaterThan(0);
    expect(ruleBody(panelStyles, ".nav")).toMatch(/visibility:\s*hidden/);
    expect(ruleBody(panelStyles, ".nav > :empty")).toMatch(/display:\s*none/);
    expect(ruleBody(panelStyles, ".nav > *")).toMatch(/min-height:\s*2\.75rem/);
  });

  it("never shows the template React's stream leaves before a pending item", () => {
    expect(ruleBody(panelStyles, ".nav > template:empty")).toMatch(/display:\s*none/);
    expect(rowStyles).not.toContain("template");
  });

  it("shows the navigation and no menu button from 40em", () => {
    expect(ruleBody(rowStyles, ".menuButton")).toMatch(/display:\s*none/);
    expect(ruleBody(rowStyles, '.nav[data-open="true"]')).toMatch(/display:\s*flex/);
  });
});

// implements FR-5 of responsive-header-and-layout-polish
describe("menu motion", () => {
  const motionStyles = stylesheet.slice(stylesheet.indexOf("@media (prefers-reduced-motion: reduce)"));

  it("grows the panel, moves the items and turns the bars on the spring tokens", () => {
    expect(ruleBody(panelStyles, '.nav[data-moving="true"]::before')).toContain(
      "height var(--spring-panel-time) var(--spring-panel)",
    );
    expect(ruleBody(panelStyles, '.nav[data-open="true"]::before')).toMatch(/height:\s*100%/);
    expect(ruleBody(panelStyles, '.nav[data-moving="true"] > *')).toContain(
      "transform var(--spring-item-time) var(--spring-item)",
    );
    expect(ruleBody(panelStyles, ".bars > span")).toContain("var(--spring-bars-time) var(--spring-bars)");
    expect(ruleBody(panelStyles, '.menuButton[aria-expanded="true"] .bars > span:first-child')).toContain(
      "rotate(45deg)",
    );
  });

  it("starts the items 80ms after the press and 50ms apart, and takes them away 30ms apart, last first", () => {
    expect(ruleBody(panelStyles, '.nav[data-open="true"] > *')).toContain("calc(80ms + var(--enter-order, 0) * 50ms)");
    expect(ruleBody(panelStyles, '.nav[data-moving="true"] > *')).toContain("calc(var(--leave-order, 0) * 30ms)");
    expect(ruleBody(panelStyles, ".nav > :nth-child(4)")).toContain("--enter-order: 3");
    // The settings row is not counted, so it does not hold the items back.
    expect(ruleBody(panelStyles, ".nav > :nth-last-child(4 of :not(.settings))")).toContain("--leave-order: 3");
  });

  it("hides the closing menu only after it has moved", () => {
    expect(ruleBody(panelStyles, ".nav")).toContain("--menu-leave-time: calc(5 * 30ms + var(--spring-item-time))");
    expect(ruleBody(panelStyles, '.nav[data-moving="true"]')).toContain("visibility 0s linear var(--menu-leave-time)");
    expect(ruleBody(panelStyles, '.nav[data-open="true"]')).toContain("transition-delay: 0s");
  });

  it("gives a menu at rest no transition, so a resized window replays nothing", () => {
    expect(ruleBody(panelStyles, ".nav")).not.toMatch(/transition:/);
    expect(ruleBody(panelStyles, ".nav > *")).not.toMatch(/transition:/);
    expect(ruleBody(panelStyles, ".nav::before")).not.toMatch(/transition:/);
  });

  it("moves nothing from 40em or with reduced motion asked for", () => {
    expect(ruleBody(rowStyles, '.nav[data-moving="true"],\n  .nav[data-open="true"]')).toMatch(/transition:\s*none/);
    expect(ruleBody(rowStyles, '.nav[data-open="true"] > *')).toMatch(/transition:\s*none/);
    expect(ruleBody(motionStyles, '.nav[data-open="true"] > *')).toMatch(/transition:\s*none/);
    expect(motionStyles).toContain('.nav[data-moving="true"]::before');
    expect(motionStyles).toContain(".bars > span");
  });
});

const COMMENT = /\/\*[\s\S]*?\*\//g;
const HOVER_QUERY = "@media (hover: hover) {";
const HOVER_MOTION_QUERY = "@media (hover: hover) and (prefers-reduced-motion: no-preference) {";
const FOCUS_MOTION_QUERY = "@media (prefers-reduced-motion: no-preference) {";
// The settings row's button is left out of both: it is a setting, not an item.
const ITEM_HOVER_SELECTORS = [".nav a:hover", ".nav button:enabled:not(.settings *):hover"];
const ITEM_FOCUS_SELECTORS = [".nav a:focus-visible", ".nav button:enabled:not(.settings *):focus-visible"];
/** Properties that would change the size or the place of an item or its neighbours. */
const LAYOUT_PROPERTIES = /(?:^|[\s;])(?:font-weight|font-size|letter-spacing|margin[\w-]*|padding[\w-]*|width|height|border[\w-]*|display|transform|translate|scale)\s*:/;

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

/** The declarations of every rule in `css` whose comma-separated selector list holds `selector`. */
function declarationsFor(css: string, selector: string): string {
  const rules = [...css.replace(COMMENT, "").matchAll(/([^{}]+){([^{}]*)}/g)];
  const matching = rules.filter(([, selectors]) => selectors.split(",").some((one) => one.trim() === selector));
  return matching.map(([, , declarations]) => declarations).join("\n");
}

function withoutBlock(css: string, opening: string): string {
  return css.replace(`${opening}${blockBody(css, opening)}}`, "");
}

const hoverBlock = blockBody(stylesheet, HOVER_QUERY);
const hoverMotionBlock = blockBody(stylesheet, HOVER_MOTION_QUERY);
const focusMotionBlock = blockBody(stylesheet, FOCUS_MOTION_QUERY);
const outsideMotionQueries = [HOVER_MOTION_QUERY, FOCUS_MOTION_QUERY].reduce(withoutBlock, stylesheet);
/** Everything the hover media queries do not hold. */
const outsideHoverQuery = [HOVER_QUERY, HOVER_MOTION_QUERY].reduce(withoutBlock, stylesheet);

// implements FR-6 of vintage-design-upgrade (interaction-styling)
describe("menu item hover", () => {
  it("changes colour and look on hover only inside the hover media query, so a tap does nothing", () => {
    for (const selector of ITEM_HOVER_SELECTORS) {
      expect(hoverBlock).toContain(selector);
      expect(outsideHoverQuery).not.toContain(selector);
      expect(declarationsFor(hoverBlock, selector)).toMatch(/color:\s*var\(--color-accent\)/);
      expect(declarationsFor(hoverBlock, selector)).toMatch(/text-shadow:[^;]*currentColor/);
    }
  });

  it("gives keyboard focus the same colour and look outside the hover query", () => {
    for (const selector of ITEM_FOCUS_SELECTORS) {
      expect(declarationsFor(outsideHoverQuery, selector)).toMatch(/color:\s*var\(--color-accent\)/);
      expect(declarationsFor(outsideHoverQuery, selector)).toMatch(/text-shadow:[^;]*currentColor/);
    }
  });

  it("sways once, on hover and on focus, over about half a second", () => {
    const sway = /animation:\s*sway 0\.55s ease-in-out/;

    for (const selector of ITEM_HOVER_SELECTORS) expect(declarationsFor(hoverMotionBlock, selector)).toMatch(sway);
    for (const selector of ITEM_FOCUS_SELECTORS) expect(declarationsFor(focusMotionBlock, selector)).toMatch(sway);
  });

  it("turns the sway on the rotate property, which the panel's own transform leaves alone", () => {
    const keyframes = blockBody(stylesheet, "@keyframes sway {");

    expect(keyframes).toMatch(/rotate:\s*-3deg/);
    expect(keyframes).not.toMatch(/transform/);
  });

  it("does not react when the item is disabled", () => {
    expect(stylesheet).not.toMatch(/\.nav button:(?:hover|focus-visible)/);
  });

  // implements FR-8 of ui-polish-and-theme-switcher
  it("leaves the settings row's button out of the items' hover, focus and sway", () => {
    expect(stylesheet).not.toMatch(/\.nav button:enabled:(?:hover|focus-visible)/);
  });
});

// implements NFR-3 of vintage-design-upgrade (interaction-styling)
describe("menu item hover under reduced motion", () => {
  it("animates nothing outside the no-preference queries, so only colour and look change", () => {
    expect(outsideMotionQueries).not.toMatch(/animation:\s*sway/);
  });
});

// implements NFR-4 of vintage-design-upgrade (interaction-styling)
describe("menu item hover keeps the layout", () => {
  it("changes no size, margin, padding or weight on hover or focus", () => {
    for (const selector of [...ITEM_HOVER_SELECTORS, ...ITEM_FOCUS_SELECTORS]) {
      const declarations = [hoverBlock, outsideHoverQuery, hoverMotionBlock, focusMotionBlock]
        .map((css) => declarationsFor(css, selector))
        .join("\n");

      expect(declarations).not.toBe("");
      expect(declarations).not.toMatch(LAYOUT_PROPERTIES);
    }
  });
});

// implements FR-8 of ui-polish-and-theme-switcher
describe("setting row", () => {
  const motionStyles = stylesheet.slice(stylesheet.indexOf("@media (prefers-reduced-motion: reduce)"));

  it("stands under a line in the panel and neither slides nor waits its turn", () => {
    expect(ruleBody(panelStyles, ".nav > .settings")).toMatch(/border-top:\s*1px solid/);
    expect(ruleBody(panelStyles, ".nav > .settings")).toMatch(/transform:\s*none/);
    const opening = ruleBody(panelStyles, '.nav[data-open="true"] > .settings');
    // 80ms is when the first item starts: no place in the stagger, only the sheet's head start.
    expect(opening).toContain("transition: opacity var(--spring-item-time) var(--spring-item) 80ms");
    expect(opening).not.toContain("transform");
    const closing = ruleBody(panelStyles, '.nav[data-moving="true"] > .settings');
    expect(closing).toContain("transition: opacity var(--spring-item-time) var(--spring-item)");
  });

  it("has no line in the row, and moves nothing there or under reduced motion", () => {
    expect(ruleBody(rowStyles, '.nav[data-open="true"] > .settings')).toMatch(/border-top:\s*0/);
    expect(ruleBody(rowStyles, '.nav[data-open="true"] > .settings')).toMatch(/transition:\s*none/);
    expect(ruleBody(motionStyles, '.nav[data-open="true"] > .settings')).toMatch(/transition:\s*none/);
  });
});
