// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const CSS_PATH = new URL("../globals.css", import.meta.url);
const SOURCE_DIR = "src";
const STYLED_SOURCE = /\.(css|tsx?)$/;
const TEST_FOLDER = /\/tests\//;
const REMOVED_FACES = /Literata|--font-literata|--font-geist-sans|--font-serif|\bGeist\(/;

const css = readFileSync(CSS_PATH, "utf8");

/** The declarations of the first rule whose selector is exactly `selector`, comments left in. */
function ruleBody(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = css.match(new RegExp(`${escaped}\\s*{([^}]*)}`));
  if (!match) throw new Error(`globals.css: no rule for ${selector}`);
  return match[1];
}

function productionSources(): string[] {
  return readdirSync(SOURCE_DIR, { recursive: true, encoding: "utf8" })
    .map((path) => join(SOURCE_DIR, path))
    .filter((path) => STYLED_SOURCE.test(path) && !TEST_FOLDER.test(`/${path}`));
}

describe("type roles", () => {
  // implements FR-4 of vintage-design-upgrade (visual-identity): text in Noto Sans, headings in Prata
  it("resolves the text face to Noto Sans and the display face to Prata", () => {
    expect(css).toMatch(/--font-sans:\s*var\(--font-noto-sans\)\s*;/);
    expect(css).toMatch(/--font-display:\s*var\(--font-prata\)[^;]*;/);
  });

  // implements FR-4 of vintage-design-upgrade (visual-identity)
  it("draws every level-1 and level-2 heading in the display face through one base rule", () => {
    expect(css).toMatch(/@layer base\s*{[\s\S]*h1,\s*h2\s*{\s*font-family:\s*var\(--font-display\)/);
  });

  // implements FR-4 of vintage-design-upgrade (visual-identity): Prata has one weight, so bold is never faked
  it("forbids synthesised bold on the document", () => {
    expect(ruleBody("html")).toMatch(/font-synthesis-weight:\s*none/);
  });

  // implements FR-4 of vintage-design-upgrade (visual-identity)
  it("body text uses the text face token", () => {
    expect(ruleBody("body")).toMatch(/font-family:\s*var\(--font-sans\)/);
  });

  // implements NFR-5 of vintage-design-upgrade (visual-identity): the replaced faces are gone
  it("keeps no reference to Literata, Geist Sans or the old serif token", () => {
    const offenders = productionSources().filter((path) => REMOVED_FACES.test(readFileSync(path, "utf8")));

    expect(offenders).toEqual([]);
  });
});
