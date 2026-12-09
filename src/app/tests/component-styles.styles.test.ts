// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const SOURCE_DIR = "src";
const TOKENS_FILE = "src/app/globals.css";
const STYLED_SOURCE = /\.(css|tsx?)$/;
const TEST_FOLDER = /\/tests\//;
const COMMENT = /\/\*[\s\S]*?\*\//g;
/** `color-mix(…)` with at most one level of nested parentheses: the one place `black` and `white` are allowed. */
const COLOR_MIX = /color-mix\((?:[^()]|\([^()]*\))*\)/g;
const COLOUR_FUNCTION = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/;
const ARBITRARY_COLOUR_CLASS = /\[(?:#[0-9a-fA-F]{3,8}|(?:rgba?|hsla?|oklch)\()/;
const NAMED_COLOUR = /:[^;{}]*\b(?:white|black|red|green|blue|yellow|orange|purple|violet|pink|gray|grey|brown)\b/;
/** Families a stylesheet may name: the tokens, and the generic ones. */
const ALLOWED_FAMILY = /^(?:var\(--font-[\w-]+\)|inherit|monospace|sans-serif|serif|system-ui|ui-monospace)$/;
const NAMED_FAMILY_CLASS = /\bfont-\[/;

function sources(): string[] {
  return readdirSync(SOURCE_DIR, { recursive: true, encoding: "utf8" })
    .map((path) => join(SOURCE_DIR, path))
    .filter((path) => STYLED_SOURCE.test(path) && !TEST_FOLDER.test(`/${path}`) && path !== TOKENS_FILE);
}

// Walked once: every table below reads from these lists at collection time.
const SOURCE_FILES = sources();
const STYLESHEETS = SOURCE_FILES.filter((path) => path.endsWith(".css"));

function withoutComments(css: string): string {
  return css.replace(COMMENT, "");
}

function familiesOf(css: string): string[] {
  return [...withoutComments(css).matchAll(/font-family:\s*([^;}]+)/g)]
    .flatMap((match) => match[1].split(","))
    .map((family) => family.trim());
}

describe("component styles use tokens only", () => {
  it("finds the component stylesheets", () => {
    expect(STYLESHEETS.length).toBeGreaterThan(0);
  });

  // implements NFR-1 of vintage-design-upgrade (visual-identity)
  it.each(STYLESHEETS)("%s holds no raw colour value", (path) => {
    const css = withoutComments(readFileSync(path, "utf8")).replace(COLOR_MIX, "");

    expect(css).not.toMatch(COLOUR_FUNCTION);
    expect(css).not.toMatch(NAMED_COLOUR);
  });

  // implements NFR-1 of vintage-design-upgrade (visual-identity): `black` and `white` only as the second part of a mix
  it("lets black or white appear only inside a color-mix()", () => {
    const sample = "a { background: color-mix(in srgb, var(--color-danger) 85%, black); color: white; }";

    expect(sample.replace(COLOR_MIX, "")).toMatch(NAMED_COLOUR);
    expect("a { background: color-mix(in srgb, var(--color-danger) 85%, black); }".replace(COLOR_MIX, "")).not.toMatch(
      NAMED_COLOUR,
    );
  });

  // implements NFR-1 of vintage-design-upgrade (visual-identity)
  it.each(STYLESHEETS)("%s names no font family but a token or a generic one", (path) => {
    const offenders = familiesOf(readFileSync(path, "utf8")).filter((family) => !ALLOWED_FAMILY.test(family));

    expect(offenders).toEqual([]);
  });

  // implements NFR-1 of vintage-design-upgrade (visual-identity)
  it("has no raw colour or family name in a class list", () => {
    const offenders = SOURCE_FILES
      .filter((path) => !path.endsWith(".css"))
      .filter((path) => {
        const source = readFileSync(path, "utf8");
        return ARBITRARY_COLOUR_CLASS.test(source) || NAMED_FAMILY_CLASS.test(source);
      });

    expect(offenders).toEqual([]);
  });
});
