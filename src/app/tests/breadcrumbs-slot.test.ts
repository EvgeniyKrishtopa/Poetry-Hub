// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const APP_DIR = "src/app";
const PAGE_GROUPS = ["(public)", "(authorized)"];
const SLOT_DIR = join(APP_DIR, "@breadcrumbs");
const PAGE_FILE = "page.tsx";

/** A slot page that passes the JSON-LD prop to `Breadcrumbs`: the word in a comment would not count. */
const JSON_LD_OPT_IN = /<Breadcrumbs\b(?:(?!\/>)[\s\S])*?\bwithJsonLd\b/;

/** The slots of the indexable pages: the authors list, an author, a poem, a collection, about and privacy. */
const JSON_LD_SLOT_PATHS = [
  "about",
  "privacy",
  "authors",
  "authors/[id]",
  "authors/[id]/poems/[poemId]",
  "authors/[id]/collections/[collectionId]",
];

/** A static slot page's segments, as it passes them: `Promise.resolve(["account", "author"])`. */
const STATIC_SEGMENTS = /Promise\.resolve\((\[[^\]]*\])\)/;

/** URL paths of every `page.tsx` under `dir`, relative to it ("" for the root page). */
function pagePaths(dir: string): string[] {
  return readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((path) => path === PAGE_FILE || path.endsWith(`/${PAGE_FILE}`))
    .filter((path) => !path.split("/").includes("tests"))
    .map((path) => path.slice(0, -PAGE_FILE.length).replace(/\/$/, ""));
}

const realPages = PAGE_GROUPS.flatMap((group) => pagePaths(join(APP_DIR, group))).sort();
const slotPages = pagePaths(SLOT_DIR).sort();

// The slot must match on every soft navigation between real pages, or Next keeps the previous trail
// on screen; and a slot page with no real page would make a missing URL look matched (design D1).
describe("@breadcrumbs slot", () => {
  it("finds the real pages", () => {
    expect(realPages).toContain("");
    expect(realPages.length).toBeGreaterThan(1);
  });

  // implements FR-1, FR-7 of add-breadcrumbs
  it("has exactly one slot page per real page, at the same path", () => {
    expect(slotPages).toEqual(realPages);
  });

  // implements NFR-5 of add-breadcrumbs
  // implements FR-6 of refine-author-page-and-contact
  it("keeps the poem page and has no poem list page, in either set", () => {
    expect(realPages).toContain("authors/[id]/poems/[poemId]");
    expect(realPages).not.toContain("authors/[id]/poems");
    expect(slotPages).not.toContain("authors/[id]/poems");
  });

  // implements FR-5, FR-6, NFR-5 of public-collections
  it("keeps the public collection page and has no collections list page, in either set", () => {
    expect(realPages).toContain("authors/[id]/collections/[collectionId]");
    expect(slotPages).toContain("authors/[id]/collections/[collectionId]");
    expect(realPages).not.toContain("authors/[id]/collections");
    expect(slotPages).not.toContain("authors/[id]/collections");
  });

  // implements FR-6 of add-breadcrumbs
  it("has a default and no catch-all folder, so a URL with no page keeps its HTTP 404", () => {
    const entries = readdirSync(SLOT_DIR, { recursive: true, encoding: "utf8" });

    expect(entries).toContain("default.tsx");
    expect(entries.filter((entry) => entry.split("/").some((part) => part.includes("[...")))).toEqual([]);
  });

  // implements FR-21 of admin-moderation: the trail of /admin is the admin's alone, or the page announces itself
  it("wraps the /admin slot's trail in AdminOnly, imported from the admin feature", () => {
    const source = readFileSync(join(SLOT_DIR, "admin", PAGE_FILE), "utf8");

    expect(source).toMatch(/import \{ AdminOnly \} from "@\/features\/admin";/);
    expect(source).toMatch(/<AdminOnly>[\s\S]*<Breadcrumbs[\s\S]*<\/AdminOnly>/);
  });

  // implements FR-4 of admin-violations-feedback: the review list's trail is the admin's alone, like /admin's
  it("wraps the /admin/violations slot's trail in AdminOnly, imported from the admin feature", () => {
    const source = readFileSync(join(SLOT_DIR, "admin", "violations", PAGE_FILE), "utf8");

    expect(source).toMatch(/import \{ AdminOnly \} from "@\/features\/admin";/);
    expect(source).toMatch(/<AdminOnly>[\s\S]*<Breadcrumbs[\s\S]*<\/AdminOnly>/);
  });

  // implements FR-9 of home-page-sections: the trail of /admin/home is the admin's alone, like /admin's
  it("wraps the /admin/home slot's trail in AdminOnly, imported from the admin feature", () => {
    const source = readFileSync(join(SLOT_DIR, "admin", "home", PAGE_FILE), "utf8");

    expect(source).toMatch(/import \{ AdminOnly \} from "@\/features\/admin";/);
    expect(source).toMatch(/<AdminOnly>[\s\S]*<Breadcrumbs[\s\S]*<\/AdminOnly>/);
  });

  // implements FR-5 of web-vitals-and-search-visibility: only an indexable page's trail is described to crawlers
  it("opts into the trail's JSON-LD on the indexable pages' slots and on no other", () => {
    const optedIn = slotPages.filter((path) => JSON_LD_OPT_IN.test(readFileSync(join(SLOT_DIR, path, PAGE_FILE), "utf8")));

    expect(optedIn.sort()).toEqual([...JSON_LD_SLOT_PATHS].sort());
  });

  // implements FR-2 of add-breadcrumbs
  it("passes each static slot page's own folder path as its segments", () => {
    for (const path of slotPages.filter((slotPath) => slotPath !== "" && !slotPath.includes("["))) {
      const source = readFileSync(join(SLOT_DIR, path, PAGE_FILE), "utf8");
      const literal = STATIC_SEGMENTS.exec(source)?.[1];
      expect(literal, path).toBeDefined();
      expect(JSON.parse(literal ?? "null"), path).toEqual(path.split("/"));
    }
  });
});
