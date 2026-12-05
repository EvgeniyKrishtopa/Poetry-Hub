// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const STYLESHEET_PATH = "src/features/cookie-consent/components/CookieConsentPanel/CookieConsentPanel.module.css";
const ROW_LAYOUT_QUERY = "@media (min-width: 47.5em) {\n  .buttons";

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

// The panel hides nothing, with the failed-save notice too.
describe("cookie panel scroll room", () => {
  const ROOM = /--cookie-panel-room:\s*([\d.]+)rem/;
  const NOTICE_SELECTOR = ':global(html):has(.panel [role="alert"])';
  const PANEL_SELECTOR = ":global(html):has(.panel)";

  function roomRem(selector: string): number {
    const escaped = selector.replace(/[()[\].]/g, "\\$&");
    const rule = new RegExp(`${escaped}\\s*{([^}]*)}`);
    const body = stackedStyles.match(rule)?.[1];
    return Number(body?.match(ROOM)?.[1]);
  }

  it("leaves more room under the page when the notice makes the panel taller", () => {
    expect(roomRem(NOTICE_SELECTOR)).toBeGreaterThan(roomRem(PANEL_SELECTOR));
  });
});

// implements FR-10 of responsive-header-and-layout-polish: the widths themselves are checked in a browser
describe("cookie panel column", () => {
  it("keeps the text and the answers in one column at every width", () => {
    expect(ruleBody(stylesheet, ".layout")).toMatch(/flex-direction:\s*column/);
    expect(stylesheet).not.toMatch(/flex-direction:\s*row/);
    expect(stylesheet).not.toContain(".actions");
  });
});

// implements FR-5 and FR-10 of responsive-header-and-layout-polish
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
