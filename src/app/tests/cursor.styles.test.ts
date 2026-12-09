// @vitest-environment node
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const CSS_PATH = "src/app/globals.css";
const CURSOR_FILE = "public/cursor-pen.svg";
const SOURCE_DIR = "src";
const STYLED_SOURCE = /\.(css|tsx?)$/;
const TEST_FOLDER = /\/tests\//;
const COMMENT = /\/\*[\s\S]*?\*\//g;
const BASE_LAYER = "@layer base {";
const FINE_POINTER_QUERY = "@media (hover: hover) and (pointer: fine) {";
/** The largest size a browser accepts for a cursor image. */
const MAX_CURSOR_PX = 32;
const OVERRIDING_POINTER = /\bcursor-pointer\b|cursor:\s*pointer/;
/** Drag handles, which keep the grab hand: [path, what it must still hold]. */
const GRAB_HANDLES: readonly [string, string][] = [
  ["src/features/work-ordering/components/BoardRow/BoardRow.module.css", "cursor: grab"],
  ["src/features/admin/components/AdminUserRow/AdminUserRow.module.css", "cursor: grab"],
  ["src/features/admin/components/HomeEntryRow/HomeEntryRow.tsx", "cursor-grab"],
];

const css = readFileSync(CSS_PATH, "utf8").replace(COMMENT, "");

/** What lies between the braces of the first block that starts with `opening`, braces balanced. */
function blockBody(source: string, opening: string): string {
  const start = source.indexOf(opening);
  if (start === -1) throw new Error(`${CSS_PATH}: no block ${opening}`);
  const bodyStart = start + opening.length;
  let depth = 1;
  for (let index = bodyStart; index < source.length; index += 1) {
    if (source[index] === "{") depth += 1;
    if (source[index] === "}") depth -= 1;
    if (depth === 0) return source.slice(bodyStart, index);
  }
  throw new Error(`${CSS_PATH}: block ${opening} is not closed`);
}

const baseLayer = blockBody(css, BASE_LAYER);
const penRule = blockBody(baseLayer, FINE_POINTER_QUERY);
const penSelectors = penRule.slice(0, penRule.indexOf("{"));

function sources(): string[] {
  return readdirSync(SOURCE_DIR, { recursive: true, encoding: "utf8" })
    .map((path) => join(SOURCE_DIR, path))
    .filter((path) => STYLED_SOURCE.test(path) && !TEST_FOLDER.test(`/${path}`) && path !== CSS_PATH);
}

// implements FR-7 of vintage-design-upgrade (interaction-styling)
describe("pen cursor rule", () => {
  it("sits in the base layer behind the fine-pointer query, so a utility or a module's own cursor wins", () => {
    expect(css.indexOf(BASE_LAYER)).toBeGreaterThanOrEqual(0);
    expect(penRule).toMatch(/cursor:\s*url\("\/cursor-pen\.svg"\) 2 2, pointer;/);
  });

  it("names the pen with the tip as the click point and the system pointer as the fallback", () => {
    expect(penRule).toContain('url("/cursor-pen.svg") 2 2, pointer');
  });

  it("covers links, enabled buttons, tabs, selects and summaries", () => {
    for (const target of ["a[href]", "button:enabled", '[role="tab"]', "select:enabled", "summary"]) {
      expect(penSelectors).toContain(target);
    }
  });

  it("covers a label only when it opens a radio, a checkbox or a file input", () => {
    expect(penSelectors).toContain('label:has(input:is([type="radio"], [type="checkbox"]):enabled)');
    expect(penSelectors).toContain('input[type="file"]:enabled + label');
    const withoutControlLabels = penSelectors
      .replace('label:has(input:is([type="radio"], [type="checkbox"]):enabled)', "")
      .replace('input[type="file"]:enabled + label', "");

    expect(withoutControlLabels).not.toContain("label");
  });

  it("leaves disabled controls and text fields out", () => {
    expect(penSelectors).not.toMatch(/\bbutton(?!:enabled)\b|\bselect(?!:enabled)\b/);
    expect(penSelectors).not.toMatch(/disabled|textarea|\[type="(?:text|email|password|search|tel|url|number)"\]/);
  });

  it("is the only cursor rule in the stylesheet that names the pen", () => {
    expect(css.match(/cursor-pen\.svg/g)).toHaveLength(1);
  });
});

// implements FR-7 of vintage-design-upgrade (interaction-styling)
describe("pen cursor image", () => {
  const svg = readFileSync(CURSOR_FILE, "utf8");

  it("is a file in public, so its path is the same in development and in the production build", () => {
    expect(existsSync(CURSOR_FILE)).toBe(true);
  });

  it("is at most 32 by 32 pixels", () => {
    const width = Number(svg.match(/\swidth="(\d+)"/)?.[1]);
    const height = Number(svg.match(/\sheight="(\d+)"/)?.[1]);

    expect(width).toBeLessThanOrEqual(MAX_CURSOR_PX);
    expect(height).toBeLessThanOrEqual(MAX_CURSOR_PX);
  });
});

// implements FR-7 of vintage-design-upgrade (interaction-styling)
describe("overriding pointer styles", () => {
  it.each(sources())("%s forces no pointer cursor over the pen", (path) => {
    expect(readFileSync(path, "utf8")).not.toMatch(OVERRIDING_POINTER);
  });

  it.each(GRAB_HANDLES)("%s keeps the grab hand", (path, declaration) => {
    expect(readFileSync(path, "utf8")).toContain(declaration);
  });
});
