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
}

function toStyleRule([, rawSelector, body]: RegExpMatchArray): StyleRule {
  const selector = rawSelector.trim().replace(/\s+/g, " ");
  const declaration = body.match(FONT_STYLE);
  return { selector, fontStyle: declaration?.[1] };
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
