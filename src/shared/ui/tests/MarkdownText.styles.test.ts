// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const STYLESHEET_PATH = "src/shared/ui/MarkdownText/MarkdownText.module.css";
const COMMENT = /\/\*[\s\S]*?\*\//g;
/** A rule with no nested block, so a rule inside `@media` is matched by its own selector. */
const INNERMOST_RULE = /([^{};]+){([^{}]*)}/g;
const FONT_STYLE = /font-style:\s*([a-z]+)/;

interface StyleRule {
  readonly selector: string;
  readonly fontStyle: string | undefined;
  readonly body: string;
}

function toStyleRule([, rawSelector, body]: RegExpMatchArray): StyleRule {
  const selector = rawSelector.trim().replace(/\s+/g, " ");
  const declaration = body.match(FONT_STYLE);
  return { selector, fontStyle: declaration?.[1], body };
}

const stylesheet = readFileSync(STYLESHEET_PATH, "utf8");
const stylesheetCode = stylesheet.replace(COMMENT, "");
const ruleMatches = [...stylesheetCode.matchAll(INNERMOST_RULE)];
const rules = ruleMatches.map(toStyleRule);

function selectorsWithFontStyle(fontStyle: string): string[] {
  const matching = rules.filter((rule) => rule.fontStyle === fontStyle);
  return matching.map((rule) => rule.selector);
}

function positionOf(selector: string): number {
  const position = rules.findIndex((rule) => rule.selector === selector);
  if (position < 0) throw new Error(`${STYLESHEET_PATH}: no rule for ${selector}`);
  return position;
}

/** The declarations of the first rule whose selector is exactly `selector`. */
function declarationsOf(selector: string): string {
  return rules[positionOf(selector)].body;
}

describe("poem text block", () => {
  // implements FR-1 of collapsible-collections-and-polish
  it("is as wide as its content and never wider than its container", () => {
    const poem = declarationsOf(".poem");

    expect(poem).toMatch(/(?:^|[\s;])width:\s*fit-content/);
    expect(poem).toMatch(/max-width:\s*100%/);
  });

  // implements FR-1 of collapsible-collections-and-polish
  it("keeps the profile's text as wide as its column", () => {
    expect(declarationsOf(".about")).not.toMatch(/width:/);
  });

  // implements FR-1 of collapsible-collections-and-polish
  it("ends the epigraph at the block's right edge, each line right-aligned", () => {
    const epigraph = declarationsOf(".epigraph");

    expect(epigraph).toMatch(/margin:\s*0 0 1\.5rem auto/);
    expect(epigraph).toMatch(/text-align:\s*right/);
  });

  // implements FR-1 of collapsible-collections-and-polish
  it("centres the separator in the block", () => {
    const separator = declarationsOf(".separator");

    expect(separator).toMatch(/text-align:\s*center/);
    // A width or a side margin of its own would move the centre away from the block's.
    expect(separator).not.toMatch(/width:/);
    expect(separator).toMatch(/margin:\s*0 0 1\.5rem;/);
  });

  // implements NFR-5 of collapsible-collections-and-polish
  it("takes every colour from a token", () => {
    const colours = [...stylesheetCode.matchAll(/(?:^|[\s;])color:\s*([^;}]+)/g)];
    const values = colours.map(([, value]) => value.trim());

    expect(values.length).toBeGreaterThan(0);
    for (const value of values) expect(value).toMatch(/^var\(--color-[\w-]+\)$/);
  });
});

// implements FR-7 of responsive-header-and-layout-polish
describe("poem text styles", () => {
  it("sets italic only on poem emphasis, the epigraph and the profile quote, so stanzas stay upright", () => {
    expect(selectorsWithFontStyle("italic")).toEqual([".about blockquote", ".poem em", ".epigraph"]);
  });

  it("keeps emphasis inside the epigraph upright", () => {
    expect(selectorsWithFontStyle("normal")).toContain(".epigraph em");
  });

  it("declares the epigraph emphasis after the poem emphasis, so it wins at equal specificity", () => {
    expect(positionOf(".epigraph em")).toBeGreaterThan(positionOf(".poem em"));
  });
});
