// @vitest-environment node
import { existsSync, readFileSync, statSync } from "node:fs";

import { describe, expect, it } from "vitest";

const LOGO_FILES = ["public/logo-light.svg", "public/logo-dark.svg"];
const ICON_FILES = ["src/app/icon.svg", "src/app/favicon.ico"];
const ICO_TYPE_ICON = 1;
const ICO_HEADER_BYTES = 6;
const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const HTTP_REFERENCE = /https?:\/\/[^"'\s)]+/g;

/** Every web address a file mentions, the SVG namespace aside: an image must not point at another host. */
function externalReferences(markup: string): string[] {
  const references = markup.match(HTTP_REFERENCE) ?? [];
  return references.filter((reference) => reference !== SVG_NAMESPACE);
}

// implements FR-1, FR-2 of vintage-design-upgrade (visual-identity)
describe("logo and tab icon files", () => {
  it.each([...LOGO_FILES, ...ICON_FILES])("ships %s", (path) => {
    expect(existsSync(path)).toBe(true);
    expect(statSync(path).size).toBeGreaterThan(0);
  });

  it("keeps the .ico fallback a real icon file with sizes inside", () => {
    const header = readFileSync("src/app/favicon.ico").subarray(0, ICO_HEADER_BYTES);
    const reservedField = header.readUInt16LE(0);
    const type = header.readUInt16LE(2);
    const imageCount = header.readUInt16LE(4);
    expect(reservedField).toBe(0);
    expect(type).toBe(ICO_TYPE_ICON);
    expect(imageCount).toBeGreaterThan(0);
  });
});

const DARK_MEDIA_BLOCK = /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{([\s\S]*)\}\s*<\/style>/;
const DARK_DISC_COLOUR = "#131211";
const HEX_COLOUR = /#[0-9a-f]{6}/gi;

/** The colours a markup names, lower-cased and without repeats. */
function coloursOf(markup: string): Set<string> {
  const colours = markup.match(HEX_COLOUR) ?? [];
  return new Set(colours.map((colour) => colour.toLowerCase()));
}

// implements FR-13 of ui-polish-and-theme-switcher (visual-identity)
describe("tab icon colour sets", () => {
  const icon = readFileSync("src/app/icon.svg", "utf8");
  const darkBlock = icon.match(DARK_MEDIA_BLOCK)?.[1] ?? "";

  it("takes the dark logo's colours on a dark disc under the device setting", () => {
    const darkLogoColours = coloursOf(readFileSync("public/logo-dark.svg", "utf8"));
    const iconDarkColours = coloursOf(darkBlock);

    expect(darkBlock).not.toBe("");
    expect(darkBlock).toContain(`.disc{fill:${DARK_DISC_COLOUR}`);
    for (const colour of iconDarkColours) expect(darkLogoColours).toContain(colour);
  });

  it("keeps the light set outside the media query, for a browser that cannot apply it", () => {
    const lightMarkup = icon.replace(DARK_MEDIA_BLOCK, "</style>");

    expect(coloursOf(lightMarkup)).toContain("#fbf8f3");
    expect(coloursOf(lightMarkup)).not.toContain(DARK_DISC_COLOUR);
  });

  it("follows the device only, never the header's theme choice", () => {
    expect(icon).not.toContain("data-theme");
  });
});

// implements NFR-5 of vintage-design-upgrade (visual-identity)
describe("self-hosted images", () => {
  it.each([...LOGO_FILES, "src/app/icon.svg"])("%s holds no live text, font, outside address or provenance block", (path) => {
    const markup = readFileSync(path, "utf8");
    expect(markup).not.toMatch(/<text[\s>]/);
    expect(markup).not.toMatch(/font-family/);
    expect(markup).not.toMatch(/<metadata/);
    expect(externalReferences(markup)).toEqual([]);
  });
});
