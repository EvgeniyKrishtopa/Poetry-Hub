// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const COMPONENTS_DIR = "src/features/home/components";
const CARD_STYLESHEETS = [`${COMPONENTS_DIR}/WorkCard/WorkCard.module.css`, `${COMPONENTS_DIR}/AuthorCard/AuthorCard.module.css`];
const HEADING_STYLESHEET = `${COMPONENTS_DIR}/SectionHeading/SectionHeading.module.css`;
const GLOBALS_STYLESHEET = "src/app/globals.css";

function read(path: string): string {
  return readFileSync(path, "utf8");
}

/** The text of the first `@media` block whose condition is `condition`, nested blocks included. */
function mediaBlock(css: string, condition: string): string {
  const start = css.indexOf(`@media (${condition})`);
  if (start === -1) throw new Error(`no @media (${condition})`);
  const open = css.indexOf("{", start);
  let depth = 0;
  for (let index = open; index < css.length; index += 1) {
    if (css[index] === "{") depth += 1;
    if (css[index] === "}") depth -= 1;
    if (depth === 0) return css.slice(open + 1, index);
  }
  throw new Error(`unclosed @media (${condition})`);
}

/** The css with every `@media` block cut out, so what is left is what applies at rest and always. */
function outsideMedia(css: string): string {
  let rest = css;
  while (rest.includes("@media")) {
    const start = rest.indexOf("@media");
    const open = rest.indexOf("{", start);
    let depth = 0;
    let end = open;
    for (; end < rest.length; end += 1) {
      if (rest[end] === "{") depth += 1;
      if (rest[end] === "}") depth -= 1;
      if (depth === 0) break;
    }
    rest = rest.slice(0, start) + rest.slice(end + 1);
  }
  return rest;
}

describe.each(CARD_STYLESHEETS)("%s", (path) => {
  const css = read(path);

  // implements FR-10 of vintage-design-upgrade (interaction-styling)
  it("turns the border copper on hover only where hovering exists, and on keyboard focus always", () => {
    expect(mediaBlock(css, "hover: hover")).toMatch(/\.link:hover \.card\s*{[^}]*border-color:\s*var\(--color-accent\)/);
    expect(outsideMedia(css)).toMatch(/\.link:focus-visible \.card\s*{[^}]*border-color:\s*var\(--color-accent\)/);
    expect(outsideMedia(css)).not.toMatch(/:hover/);
  });

  // implements FR-10, NFR-3 of vintage-design-upgrade (interaction-styling)
  it("lifts the inner box 3 px only when motion is allowed, and never moves the link itself", () => {
    const motion = mediaBlock(css, "prefers-reduced-motion: no-preference");

    expect(motion).toMatch(/\.link:hover \.card\s*{[^}]*transform:\s*translateY\(-3px\)/);
    expect(motion).toMatch(/\.link:focus-visible \.card\s*{[^}]*transform:\s*translateY\(-3px\)/);
    expect(outsideMedia(css)).not.toMatch(/translateY/);
    expect(css).not.toMatch(/\.link\s*{/);
  });

  // implements FR-10, NFR-4 of vintage-design-upgrade (interaction-styling)
  it("transitions the border and the lift, and no hover rule changes size, weight or spacing", () => {
    expect(css).toMatch(/transition:[^;]*border-color[^;]*transform/);
    const hoverRules = css.match(/\.link:(hover|focus-visible) \.card\s*{[^}]*}/g) ?? [];
    expect(hoverRules.length).toBeGreaterThan(0);
    for (const rule of hoverRules) expect(rule).not.toMatch(/width|height|margin|padding|font-weight|font-size|scale/);
  });

  // implements FR-1 of uniform-featured-covers
  it("fills the link's height, so the cards of one row end on one line", () => {
    expect(outsideMedia(css)).toMatch(/^\.card\s*{[^}]*\sheight:\s*100%/m);
  });
});

describe("heading rule", () => {
  const css = read(HEADING_STYLESHEET);

  // implements FR-10 of vintage-design-upgrade (interaction-styling)
  it("draws a thin copper rule that fills the row and fades out, on the default size's class only", () => {
    expect(css).toMatch(/\.ruled::after\s*{[^}]*flex:\s*1 1 0/);
    expect(css).toMatch(/\.ruled::after\s*{[^}]*height:\s*1px/);
    expect(css).toMatch(/\.ruled::after\s*{[^}]*linear-gradient\(90deg,\s*var\(--color-copper-mid\),\s*transparent\)/);
    expect(css).not.toMatch(/\.large[^{]*::after/);
    expect(css).not.toMatch(/\.heading[^{]*::after/);
  });
});

describe("card background tokens", () => {
  // implements FR-10 of vintage-design-upgrade (interaction-styling): cards no longer change fill on hover
  it("no longer declares a card hover fill", () => {
    expect(read(GLOBALS_STYLESHEET)).not.toMatch(/card-bg-hover/);
  });
});
