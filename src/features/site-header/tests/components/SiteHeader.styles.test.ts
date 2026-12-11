// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const STYLESHEET_PATH = "src/features/site-header/components/SiteHeader/SiteHeader.module.css";

const stylesheet = readFileSync(STYLESHEET_PATH, "utf8");

/** The declarations of the first rule whose selector is `selector` in the stylesheet. */
function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.]/g, "\\$&");
  const rule = new RegExp(`${escaped}\\s*{([^}]*)}`);
  const match = stylesheet.match(rule);
  if (!match) throw new Error(`${STYLESHEET_PATH}: no rule for ${selector}`);
  return match[1];
}

// implements FR-1 of vintage-design-upgrade (site-header): the layout itself is checked in a browser
describe("logo size", () => {
  it("grows the logo's height from 32px at 320px to 40px at 896px and keeps its ratio", () => {
    const logo = ruleBody(".logo");
    expect(logo).toContain("height: clamp(2rem, 1.7222rem + 1.3889vw, 2.5rem)");
    expect(logo).toMatch(/width:\s*auto/);
  });

  it("leaves no line box around the logo, so the header keeps its height", () => {
    expect(ruleBody(".wordmark")).toMatch(/line-height:\s*0/);
    expect(ruleBody(".logo")).toMatch(/display:\s*block/);
  });
});

// implements FR-10 of ui-polish-and-theme-switcher (visual-identity)
describe("logo by theme", () => {
  const darkDevice = stylesheet.slice(stylesheet.indexOf("@media (prefers-color-scheme: dark)"));

  it("hides the dark drawing by default", () => {
    expect(ruleBody(".logoDark")).toMatch(/display:\s*none/);
  });

  it("swaps the drawings on a dark device, unless the reader chose light", () => {
    expect(darkDevice).toMatch(/:global\(:root:not\(\[data-theme="light"\]\)\) \.logoLight\s*{\s*display:\s*none/);
    expect(darkDevice).toMatch(/:global\(:root:not\(\[data-theme="light"\]\)\) \.logoDark\s*{\s*display:\s*block/);
  });

  it("swaps the drawings when the reader chose dark, on any device", () => {
    expect(stylesheet).toMatch(/\n:global\(:root\[data-theme="dark"\]\) \.logoLight\s*{\s*display:\s*none/);
    expect(stylesheet).toMatch(/\n:global\(:root\[data-theme="dark"\]\) \.logoDark\s*{\s*display:\s*block/);
  });
});
