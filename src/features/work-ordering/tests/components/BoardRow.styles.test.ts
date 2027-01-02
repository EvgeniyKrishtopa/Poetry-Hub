// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const STYLESHEET = "src/features/work-ordering/components/BoardRow/BoardRow.module.css";
const COMMENT = /\/\*[\s\S]*?\*\//g;
const WIDE_SCREEN_BLOCK = /@media \(min-width: 40rem\)\s*{((?:[^{}]*{[^{}]*})*)\s*}/;

const source = readFileSync(STYLESHEET, "utf8");
const css = source.replace(COMMENT, "");

/** The declarations of the first rule in `rules` whose selector is exactly `selector`. */
function ruleBody(selector: string, rules = css): string {
  const escaped = selector.replace(/[.:]/g, "\\$&");
  const match = new RegExp(`(?:^|[\\n}])\\s*${escaped}\\s*{([^}]*)}`).exec(rules);
  if (!match) throw new Error(`BoardRow.module.css: no rule for ${selector}`);
  return match[1];
}

describe("BoardRow handle", () => {
  // implements FR-5 of long-title-overflow: a two-line title never squeezes the drag handle
  it("keeps its 2rem square and does not shrink in the flex row", () => {
    const body = ruleBody(".handle");

    expect(body).toMatch(/flex:\s*none/);
    expect(body).toMatch(/width:\s*2rem/);
    expect(body).toMatch(/height:\s*2rem/);
  });
});

describe("BoardRow title", () => {
  // implements FR-5 of vintage-design-upgrade (interaction-styling): the module's own unlayered rule beats any utility
  it.each([".title:hover", ".title:focus-visible"])("turns red on %s with the title-hover token", (selector) => {
    expect(ruleBody(selector)).toMatch(/color:\s*var\(--color-title-hover\)/);
  });

  // implements FR-5 of vintage-design-upgrade (interaction-styling)
  it("keeps the colour transition and the focus ring", () => {
    expect(ruleBody(".title")).toMatch(/transition:\s*color/);
    expect(ruleBody(".title:focus-visible")).toMatch(/outline:\s*2px solid var\(--color-accent\)/);
  });
});

describe("BoardRow of a collection", () => {
  const wideScreen = WIDE_SCREEN_BLOCK.exec(css)?.[1] ?? "";

  // implements FR-3 of collapsible-collections-and-polish
  it("stands the count under the title below 640 px and before the button from 640 px", () => {
    expect(ruleBody(".collection")).toMatch(/grid-template-columns:\s*2rem minmax\(0, 1fr\) 2rem;/);
    expect(ruleBody(".count")).toMatch(/grid-area:\s*2 \/ 2;/);
    expect(ruleBody(".count")).toMatch(/white-space:\s*nowrap/);
    expect(ruleBody(".collection", wideScreen)).toMatch(/grid-template-columns:\s*2rem minmax\(0, 1fr\) auto 2rem;/);
    expect(ruleBody(".count", wideScreen)).toMatch(/grid-area:\s*auto/);
  });

  // implements FR-3 of collapsible-collections-and-polish: a title of two lines leaves the button on its first line
  it("keeps the handle and the button at the top of the row", () => {
    expect(ruleBody(".collection")).toMatch(/align-items:\s*start/);
  });
});
