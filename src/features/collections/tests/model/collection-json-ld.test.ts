import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SITE_URL_ENV } from "@/shared/lib/seo/seo.constants";

import { buildCollectionJsonLd } from "../../model/collection-json-ld";
import type { PublicCollection } from "../../model/public-collections.types";

const SITE_URL = "https://example.org";
const AUTHOR_ID = "8f14e45f-ceea-4e67-a1b2-3c4d5e6f7a8b";
const COLLECTION_ID = "5d4c3b2a-1f0e-4d9c-8b7a-6f5e4d3c2b1a";
const AUTHOR_URL = `${SITE_URL}/authors/${AUTHOR_ID}`;
const STATION_ID = "30000000-0000-4000-8000-000000000052";
const GARDEN_ID = "30000000-0000-4000-8000-000000000051";

const AUTUMN: PublicCollection = {
  id: COLLECTION_ID,
  title: "Осенний цикл",
  description: "Стихи об осени.",
  poems: [
    { id: STATION_ID, title: "Ночной вокзал" },
    { id: GARDEN_ID, title: "Осенний сад" },
  ],
};

/** What a crawler reads: the node as serialised, so a property set to `undefined` is gone. */
function parsed(collection: PublicCollection): Record<string, unknown> {
  const node = buildCollectionJsonLd({ collection, authorId: AUTHOR_ID, authorName: "Анна Ахматова" });
  return JSON.parse(JSON.stringify(node));
}

describe("buildCollectionJsonLd", () => {
  beforeEach(() => {
    vi.stubEnv(SITE_URL_ENV, SITE_URL);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // implements FR-5 of web-vitals-and-search-visibility
  it("gives the collection's name and address, its author, its description and each poem in order", () => {
    expect(parsed(AUTUMN)).toEqual({
      "@type": "CollectionPage",
      name: "Осенний цикл",
      url: `${AUTHOR_URL}/collections/${COLLECTION_ID}`,
      author: { "@type": "Person", name: "Анна Ахматова", url: AUTHOR_URL },
      description: "Стихи об осени.",
      hasPart: [
        { "@type": "CreativeWork", name: "Ночной вокзал", url: `${AUTHOR_URL}/poems/${STATION_ID}` },
        { "@type": "CreativeWork", name: "Осенний сад", url: `${AUTHOR_URL}/poems/${GARDEN_ID}` },
      ],
    });
  });

  // implements FR-5 of web-vitals-and-search-visibility
  it("leaves out the description for a collection that has none, and still lists both poems", () => {
    const node = parsed({ ...AUTUMN, description: null });

    expect(node).not.toHaveProperty("description");
    expect(node.hasPart).toHaveLength(2);
  });
});
