// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const STYLESHEET = "src/features/authors/components/AuthorListContent/AuthorListContent.module.css";
const GROWN = /transform:\s*translateX\(6px\) scale\(1\.04\)/;

/** The text inside the first `@media` block whose condition is `condition`, and the css with that block cut out. */
function splitMedia(css: string, condition: string): { inside: string; outside: string } {
  const start = css.indexOf(`@media (${condition})`);
  if (start === -1) throw new Error(`no @media (${condition})`);
  const open = css.indexOf("{", start);
  let depth = 0;
  for (let index = open; index < css.length; index += 1) {
    if (css[index] === "{") depth += 1;
    if (css[index] === "}") depth -= 1;
    if (depth === 0) return { inside: css.slice(open + 1, index), outside: css.slice(0, start) + css.slice(index + 1) };
  }
  throw new Error(`unclosed @media (${condition})`);
}

const css = readFileSync(STYLESHEET, "utf8");
const motion = splitMedia(css, "prefers-reduced-motion: no-preference");
const hover = splitMedia(motion.inside, "hover: hover");

describe("directory name hover", () => {
  // implements FR-3 of ui-polish-and-theme-switcher (interaction-styling)
  it("grows and shifts the hovered name only on a device that can hover", () => {
    expect(hover.inside).toMatch(/\.name:hover\s*{/);
    expect(hover.inside).toMatch(GROWN);
    expect(hover.outside).not.toMatch(/:hover/);
  });

  // implements FR-3 of ui-polish-and-theme-switcher (interaction-styling): keyboard focus on every device
  it("grows and shifts on keyboard focus outside the hover query", () => {
    expect(hover.outside).toMatch(/\.name:focus-visible\s*{[^}]*translateX\(6px\) scale\(1\.04\)/);
  });

  // implements FR-3 of ui-polish-and-theme-switcher (interaction-styling): from its left edge, over 0.2 s
  it("eases the transform over 0.2 s from the left edge", () => {
    expect(hover.outside).toMatch(/\.name\s*{[^}]*transform-origin:\s*left center/);
    expect(hover.outside).toMatch(/\.name\s*{[^}]*transition:[^;]*transform 0\.2s ease/);
  });

  // implements FR-3 of ui-polish-and-theme-switcher (interaction-styling): a resting pointer keeps the hover
  it("covers the strip the shift leaves behind while hovered", () => {
    expect(hover.inside).toMatch(/\.name:hover::before\s*{[^}]*right:\s*100%;[^}]*width:\s*6px/);
  });

  // implements NFR-1 of ui-polish-and-theme-switcher
  it("neither grows nor moves under reduced motion", () => {
    expect(motion.outside).not.toMatch(/transform|translate|scale/);
  });

  // implements NFR-2 of ui-polish-and-theme-switcher
  it("changes nothing but the transform, so no neighbour moves", () => {
    const states = css.match(/\.name:(hover|focus-visible)\s*{[^}]*}/g) ?? [];

    expect(states).toHaveLength(2);
    for (const rule of states) expect(rule.match(/[\w-]+(?=\s*:\s*[^;{}]+;)/g)).toEqual(["transform"]);
  });

  // implements FR-3 of ui-polish-and-theme-switcher (interaction-styling): the page never scrolls sideways
  it("clips what grows past the list's edge, leaving room for the focus ring", () => {
    expect(css).toMatch(/\.list\s*{[^}]*margin-inline:\s*-4px;[^}]*padding-inline:\s*4px;[^}]*overflow-x:\s*clip/);
  });
});
