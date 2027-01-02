import { describe, expect, it } from "vitest";

import { collectionPoemsPath } from "../../model/collection-paths";

const COLLECTION_ID = "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d";

describe("collection poems paths", () => {
  // implements FR-3 of add-poems-to-collections
  it("builds the collection poems page path", () => {
    expect(collectionPoemsPath(COLLECTION_ID)).toBe(`/account/poems/collections/${COLLECTION_ID}/poems`);
  });
});
