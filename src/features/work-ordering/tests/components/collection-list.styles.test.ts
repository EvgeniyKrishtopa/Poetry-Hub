// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const COMPONENTS = "src/features/work-ordering/components";
const COMMENT = /\/\*[\s\S]*?\*\//g;
const REDUCED_MOTION_BLOCK = /@media \(prefers-reduced-motion: reduce\)\s*{((?:[^{}]*{[^{}]*})*)\s*}/;

function stylesOf(component: string): string {
  const source = readFileSync(`${COMPONENTS}/${component}/${component}.module.css`, "utf8");
  return source.replace(COMMENT, "");
}

/** The declarations of the first rule in `rules` whose selector is exactly `selector`. */
function declarationsOf(rules: string, selector: string): string {
  const escaped = selector.replace(/[.:[\]]/g, "\\$&");
  const match = new RegExp(`(?:^|[\\n}])\\s*${escaped}\\s*{([^}]*)}`).exec(rules);
  if (match === null) throw new Error(`no rule for ${selector}`);
  return match[1];
}

describe("BoardCollectionItem styles", () => {
  const css = stylesOf("BoardCollectionItem");

  // implements FR-5 of collapsible-collections-and-polish
  it("draws a line below each collection", () => {
    expect(declarationsOf(css, ".collection")).toMatch(/border-bottom:\s*1px solid var\(--color-border\)/);
  });

  // implements FR-4 of collapsible-collections-and-polish: a drag never changes the height of a closed row
  it("marks a lifted and a target collection with an outline, which takes no room", () => {
    const marked = declarationsOf(css, ".lifted,\n.target");

    expect(marked).toMatch(/outline:\s*1px solid var\(--color-accent\)/);
    expect(marked).not.toMatch(/border(-(top|right|bottom|left|width))?:|padding|margin/);
  });
});

describe("BoardPoemList styles", () => {
  // implements FR-5 of collapsible-collections-and-polish: the canvas draws both kinds of rows on one vertical line
  it("starts the free poems' handles and titles where the collections' ones start", () => {
    const row = stylesOf("BoardRow");

    expect(declarationsOf(stylesOf("BoardCollectionItem"), ".collection")).toMatch(/padding:\s*0\.625rem 0\.25rem;/);
    // 3 px here and the row's own border of 1 px make the 4 px above.
    expect(declarationsOf(stylesOf("BoardPoemList"), ".free")).toMatch(/padding:\s*0 0\.1875rem;/);
    expect(declarationsOf(row, ".poem")).toMatch(/border:\s*1px solid transparent/);
    expect(declarationsOf(row, ".collection")).toMatch(/column-gap:\s*0\.625rem/);
    expect(declarationsOf(row, ".poem")).toMatch(/\bgap:\s*0\.625rem/);
  });

  // implements FR-6 of collapsible-collections-and-polish
  it("gives the flat list no indent and no side line", () => {
    const flat = declarationsOf(stylesOf("BoardPoemList"), ".flat");

    expect(flat).toMatch(/padding:\s*0 0\.1875rem;/);
    expect(flat).not.toMatch(/border/);
  });
});

describe("CollectionToggle styles", () => {
  const css = stylesOf("CollectionToggle");

  // implements FR-4 of collapsible-collections-and-polish
  it("turns the arrow up only while the collection is open", () => {
    expect(declarationsOf(css, '.toggle[aria-expanded="true"] .arrow')).toMatch(/transform:\s*rotate\(180deg\)/);
    expect(declarationsOf(css, ".arrow")).not.toMatch(/transform:/);
  });

  // implements NFR-4 of collapsible-collections-and-polish
  it("turns the arrow without an animation under reduced motion", () => {
    const reducedMotion = REDUCED_MOTION_BLOCK.exec(css)?.[1] ?? "";

    expect(reducedMotion).toMatch(/\.arrow\s*{\s*transition:\s*none/);
  });
});
