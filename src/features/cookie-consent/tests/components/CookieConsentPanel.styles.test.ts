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
  const escaped = selector.replace(/[.[\]()]/g, "\\$&");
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

// implements FR-14 of ui-polish-and-theme-switcher: the footer itself is checked in a browser on a short page
describe("cookie panel position", () => {
  it("is fixed to the bottom edge, out of the page's flow", () => {
    const panel = ruleBody(stackedStyles, ".panel");

    expect(panel).toMatch(/position:\s*fixed/);
    expect(panel).toMatch(/inset-inline:\s*0/);
    expect(panel).toMatch(/bottom:\s*0/);
    expect(stylesheet).not.toContain("sticky");
  });

  it("adds the scroll room under the page without taking room in the layout, so the footer keeps its place", () => {
    const body = ruleBody(stylesheet, ":global(html):has(.panel) :global(body)");
    const room = ruleBody(stylesheet, ":global(html):has(.panel) :global(body)::after");

    expect(body).toMatch(/position:\s*relative/);
    expect(room).toMatch(/position:\s*absolute/);
    expect(room).toMatch(/inset-block-start:\s*100%/);
    expect(room).toMatch(/height:\s*var\(--cookie-panel-room\)/);
    expect(stylesheet).not.toMatch(/(?<!scroll-)padding-bottom/);
  });
});

// implements FR-6 of ui-polish-and-theme-switcher
describe("cookie panel light look", () => {
  it("fills the panel with the card colour, with a line and a shadow along its top edge", () => {
    const panel = ruleBody(stackedStyles, ".panel");

    expect(panel).toMatch(/background:\s*var\(--card-bg\)/);
    expect(panel).toMatch(/border-top:\s*1px solid var\(--color-border\)/);
    expect(panel).toMatch(/box-shadow:\s*0 -\d+px/);
  });

  it("leaves both answers to the shared primary button, alike", () => {
    expect(stylesheet).not.toMatch(/\.answer\s*{[^}]*background/);
    expect(stylesheet).not.toMatch(/\.answer:(?:first|last|nth)/);
  });
});

// implements FR-5 of ui-polish-and-theme-switcher: the corner itself is checked in a browser at 320 px
describe("cookie panel close button", () => {
  it("is a 40 px round button in the page colour, in the top right corner of the layout", () => {
    const close = ruleBody(stylesheet, ".close");

    expect(close).toMatch(/position:\s*absolute/);
    expect(close).toMatch(/inset-block-start:\s*0/);
    expect(close).toMatch(/inset-inline-end:\s*0/);
    expect(close).toMatch(/width:\s*2\.5rem/);
    expect(close).toMatch(/height:\s*2\.5rem/);
    expect(close).toMatch(/border-radius:\s*50%/);
    expect(close).toMatch(/color:\s*var\(--color-foreground\)/);
  });

  it("leaves room for it in the heading's row, as tall as the button, so no text runs under it", () => {
    const heading = ruleBody(stylesheet, ".heading");

    expect(heading).toMatch(/min-height:\s*2\.5rem/);
    expect(heading).toMatch(/padding-inline-end:\s*3rem/);
    expect(ruleBody(stylesheet, ".layout")).toMatch(/position:\s*relative/);
  });
});

// implements FR-4 and NFR-1 of ui-polish-and-theme-switcher
describe("cookie panel slide", () => {
  const SLIDE_DOWN = /transform:\s*translateY\(100%\)/;
  const REDUCED_MOTION_QUERY = "@media (prefers-reduced-motion: no-preference)";

  it("slides down out of view while the save runs, and not under reduced motion", () => {
    expect(ruleBody(stylesheet, '.panel[aria-busy="true"]')).toMatch(SLIDE_DOWN);
    expect(stylesheet).toContain(REDUCED_MOTION_QUERY);
  });

  it("starts below the viewport, so it slides up when it appears", () => {
    const startingStyle = stylesheet.match(/@starting-style\s*{\s*\.panel\s*{([^}]*)}/);

    expect(startingStyle?.[1]).toMatch(SLIDE_DOWN);
  });

  it("moves over 0.3 s only inside the no-preference query", () => {
    const queryStart = stylesheet.indexOf(REDUCED_MOTION_QUERY);
    const outsideQuery = stylesheet.slice(0, queryStart);
    const insideQuery = stylesheet.slice(queryStart);

    expect(outsideQuery).not.toContain("transition");
    expect(ruleBody(insideQuery, ".panel")).toMatch(/transition:\s*transform 0\.3s/);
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
