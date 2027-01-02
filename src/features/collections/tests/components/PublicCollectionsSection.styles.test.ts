// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const STYLESHEET = "src/features/collections/components/PublicCollectionsSection/PublicCollectionsSection.module.css";
const COMMENT = /\/\*[\s\S]*?\*\//g;
const WIDE_SCREEN_BLOCK = /@media \(min-width: 40rem\)\s*{((?:[^{}]*{[^{}]*})*)\s*}/;
const REDUCED_MOTION_BLOCK = /@media \(prefers-reduced-motion: reduce\)\s*{((?:[^{}]*{[^{}]*})*)\s*}/;
const BORDER_LINE = /1px solid var\(--color-border\)/;

const source = readFileSync(STYLESHEET, "utf8");
const css = source.replace(COMMENT, "");

/** The rules inside the first block that `pattern` matches. */
function blockOf(pattern: RegExp): string {
  const match = pattern.exec(css);
  if (match === null) throw new Error(`no block for ${pattern}`);
  return match[1];
}

/** The declarations of the first rule in `rules` whose selector is exactly `selector`. */
function declarationsOf(rules: string, selector: string): string {
  const escaped = selector.replace(/[.:[\]()]/g, "\\$&");
  const match = new RegExp(`(?:^|[\\n}])\\s*${escaped}\\s*{([^}]*)}`).exec(rules);
  if (match === null) throw new Error(`no rule for ${selector}`);
  return match[1];
}

const wideScreen = blockOf(WIDE_SCREEN_BLOCK);

describe("PublicCollectionsSection styles", () => {
  // implements FR-3 of collapsible-collections-and-polish
  it("stands the count under the title below 640 px and beside it from 640 px", () => {
    expect(declarationsOf(css, ".row")).toMatch(/flex-direction:\s*column/);
    expect(declarationsOf(wideScreen, ".row")).toMatch(/flex-direction:\s*row/);
    expect(declarationsOf(wideScreen, ".count")).toMatch(/margin-left:\s*auto/);
    expect(declarationsOf(css, ".count")).toMatch(/white-space:\s*nowrap/);
  });

  // implements FR-5 of collapsible-collections-and-polish
  it("draws a line above the first collection and below each one", () => {
    expect(declarationsOf(css, ".list")).toMatch(new RegExp(`border-top:\\s*${BORDER_LINE.source}`));
    expect(declarationsOf(css, ".collection")).toMatch(new RegExp(`border-bottom:\\s*${BORDER_LINE.source}`));
  });

  // implements FR-2 of collapsible-collections-and-polish
  it("turns the arrow up only while the collection is open", () => {
    expect(declarationsOf(css, ".poems[open] .arrow")).toMatch(/transform:\s*rotate\(180deg\)/);
    expect(declarationsOf(css, ".arrow")).not.toMatch(/transform:/);
  });

  // implements FR-2 of collapsible-collections-and-polish
  it("hides the browser's own marker", () => {
    expect(declarationsOf(css, ".toggle")).toMatch(/list-style:\s*none/);
    expect(declarationsOf(css, ".toggle::-webkit-details-marker")).toMatch(/display:\s*none/);
  });

  // implements NFR-4 of collapsible-collections-and-polish
  it("turns the arrow without an animation under reduced motion", () => {
    expect(blockOf(REDUCED_MOTION_BLOCK)).toMatch(/\.arrow\s*{\s*transition:\s*none/);
  });
});
