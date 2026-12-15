import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SITE_URL_ENV } from "@/shared/lib/seo/seo.constants";

import { buildPoemJsonLd } from "../../model/poem-json-ld";
import type { PoemJsonLdInput } from "../../model/poem.types";
import { AUTUMN_GARDEN, FIXTURE_AUTHOR_ID, NIGHT_STATION } from "../poem-fixtures";

const SITE_URL = "https://example.org";
const AUTHOR_URL = `${SITE_URL}/authors/${FIXTURE_AUTHOR_ID}`;

const INPUT: PoemJsonLdInput = {
  poem: AUTUMN_GARDEN,
  authorId: FIXTURE_AUTHOR_ID,
  authorName: "Анна Ахматова",
  genre: { kind: "named", name: "Лирика" },
};

/** What a crawler reads: the node as serialised, so a property set to `undefined` is gone. */
function parsed(input: PoemJsonLdInput): Record<string, unknown> {
  return JSON.parse(JSON.stringify(buildPoemJsonLd(input)));
}

describe("buildPoemJsonLd", () => {
  beforeEach(() => {
    vi.stubEnv(SITE_URL_ENV, SITE_URL);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // implements FR-5 of web-vitals-and-search-visibility
  it("gives name, author with the author page's address, both dates, language, genre, image and the canonical address", () => {
    expect(parsed(INPUT)).toEqual({
      "@type": "CreativeWork",
      name: "Осенний сад",
      url: `${AUTHOR_URL}/poems/${AUTUMN_GARDEN.id}`,
      author: { "@type": "Person", name: "Анна Ахматова", url: AUTHOR_URL },
      datePublished: "2026-03-12",
      dateModified: "2026-04-02",
      inLanguage: "ru",
      genre: "Лирика",
      image: AUTUMN_GARDEN.illustrationUrl,
    });
  });

  // implements FR-5 of web-vitals-and-search-visibility
  it("leaves out the genre and the image for a poem that has neither", () => {
    const node = parsed({ poem: NIGHT_STATION, authorId: FIXTURE_AUTHOR_ID, authorName: "Анна", genre: { kind: "none" } });

    expect(node).not.toHaveProperty("genre");
    expect(node).not.toHaveProperty("image");
    expect(node.name).toBe("Ночной вокзал");
  });

  // implements FR-5 of web-vitals-and-search-visibility
  it("does not repeat the poem's text", () => {
    expect(JSON.stringify(buildPoemJsonLd(INPUT))).not.toContain("Листва ложится");
  });

  // implements FR-5 of web-vitals-and-search-visibility
  it("uses the canonical address for an uppercase author id", () => {
    const node = parsed({ ...INPUT, authorId: FIXTURE_AUTHOR_ID.toUpperCase() });

    expect(node.url).toBe(`${AUTHOR_URL}/poems/${AUTUMN_GARDEN.id}`);
    expect((node.author as Record<string, unknown>).url).toBe(AUTHOR_URL);
  });
});
