import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SITE_URL_ENV } from "@/shared/lib/seo/seo.constants";

import type { PublicAuthor } from "../../model/author.types";
import { buildAuthorJsonLd } from "../../model/author-json-ld";

const SITE_URL = "https://example.org";
const AUTHOR_ID = "8f14e45f-ceea-4e67-a1b2-3c4d5e6f7a8b";
const AUTHOR_URL = `${SITE_URL}/authors/${AUTHOR_ID}`;
const PHOTO_URL = "https://storage.example.org/author-photos/a.jpg";

const AUTHOR: PublicAuthor = {
  id: AUTHOR_ID,
  firstName: "Анна",
  lastName: "Ахматова",
  about: "## Поэт\n\nПишет о **городе**.",
  photoUrl: PHOTO_URL,
};

/** The page's one `Person`, the main entity of its `ProfilePage`. */
function personOf(author: PublicAuthor): Record<string, unknown> {
  const node = buildAuthorJsonLd(author);
  return node.mainEntity as Record<string, unknown>;
}

describe("buildAuthorJsonLd", () => {
  beforeEach(() => {
    vi.stubEnv(SITE_URL_ENV, SITE_URL);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // implements FR-5 of web-vitals-and-search-visibility
  it("gives a ProfilePage whose main entity is the Person, with name, address, plain-text description and photo", () => {
    expect(buildAuthorJsonLd(AUTHOR)).toEqual({
      "@type": "ProfilePage",
      url: AUTHOR_URL,
      mainEntity: {
        "@type": "Person",
        name: "Анна Ахматова",
        url: AUTHOR_URL,
        description: "Поэт Пишет о городе.",
        image: PHOTO_URL,
      },
    });
  });

  // implements FR-5 of web-vitals-and-search-visibility
  it("leaves out the description when the text holds no words once the Markdown is removed", () => {
    const person = personOf({ ...AUTHOR, about: "* * *" });

    expect(JSON.parse(JSON.stringify(person))).not.toHaveProperty("description");
  });

  // implements FR-5 of web-vitals-and-search-visibility
  it("leaves out the image when the author has no photo", () => {
    const person = personOf({ ...AUTHOR, photoUrl: null });

    expect(JSON.parse(JSON.stringify(person))).not.toHaveProperty("image");
    expect(person.description).toBe("Поэт Пишет о городе.");
  });

  // implements FR-5 of web-vitals-and-search-visibility
  it("gives a Person with the name, address and photo, and no description, for an author with a photo and no «О себе» text", () => {
    const person = personOf({ ...AUTHOR, about: null });

    expect(JSON.parse(JSON.stringify(person))).toEqual({
      "@type": "Person",
      name: "Анна Ахматова",
      url: AUTHOR_URL,
      image: PHOTO_URL,
    });
  });

  // implements FR-5 of web-vitals-and-search-visibility
  it("uses the canonical, lowercase address even for an uppercase id", () => {
    const node = buildAuthorJsonLd({ ...AUTHOR, id: AUTHOR_ID.toUpperCase() });

    expect(node.url).toBe(AUTHOR_URL);
  });
});
