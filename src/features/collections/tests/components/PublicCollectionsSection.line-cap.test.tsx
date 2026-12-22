import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PublicCollectionsSection } from "../../components/PublicCollectionsSection/PublicCollectionsSection";
import { listAuthorCollections } from "../../dal/public-collections";

vi.mock("../../dal/public-collections", () => ({ listAuthorCollections: vi.fn() }));

const AUTHOR_ID = "8f14e45f-ceea-4e67-a1b2-3c4d5e6f7a8b";
const LONG_COLLECTION_TITLE = "Очень длинное название сборника ".repeat(3).trim();
const LONG_POEM_TITLE = "Очень длинное название стихотворения ".repeat(3).trim();

afterEach(() => {
  vi.clearAllMocks();
});

describe("PublicCollectionsSection", () => {
  // implements FR-5, NFR-1 of long-title-overflow
  it("caps collection and poem titles at two lines while each link name holds the whole title", async () => {
    vi.mocked(listAuthorCollections).mockResolvedValue({
      ok: true,
      collections: [
        {
          id: "7a6b5c4d-3e2f-4a1b-8c9d-0e1f2a3b4c5d",
          title: LONG_COLLECTION_TITLE,
          description: null,
          poems: [{ id: "30000000-0000-4000-8000-000000000053", title: LONG_POEM_TITLE }],
        },
      ],
    });

    render(await PublicCollectionsSection({ authorId: Promise.resolve(AUTHOR_ID) }));

    expect(screen.getByRole("link", { name: LONG_COLLECTION_TITLE })).toHaveClass("line-clamp-2");
    expect(screen.getByRole("link", { name: LONG_POEM_TITLE })).toHaveClass("line-clamp-2");
  });
});
