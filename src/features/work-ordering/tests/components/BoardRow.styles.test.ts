// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const css = readFileSync("src/features/work-ordering/components/BoardRow/BoardRow.module.css", "utf8");

/** The declarations of the first rule for `selector` (not a longer selector that starts with it). */
function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.:]/g, "\\$&");
  const match = css.match(new RegExp(`${escaped}\\s*{([^}]*)}`));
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
