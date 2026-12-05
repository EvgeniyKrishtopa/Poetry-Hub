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
    expect(ruleBody(panelStyles, ".nav > :nth-last-child(4)")).toContain("--leave-order: 3");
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
