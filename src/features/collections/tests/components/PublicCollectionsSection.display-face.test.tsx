import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PublicCollectionsSection } from "../../components/PublicCollectionsSection/PublicCollectionsSection";
import { listAuthorCollections } from "../../dal/public-collections";

vi.mock("../../dal/public-collections", () => ({ listAuthorCollections: vi.fn() }));

const AUTHOR_ID = "8f14e45f-ceea-4e67-a1b2-3c4d5e6f7a8b";

afterEach(() => {
  vi.clearAllMocks();
});

describe("PublicCollectionsSection", () => {
  // implements FR-4 of vintage-design-upgrade (visual-identity)
  it("draws collection titles and the poem titles under them in the display face", async () => {
    vi.mocked(listAuthorCollections).mockResolvedValue({
      ok: true,
      collections: [
        {
          id: "7a6b5c4d-3e2f-4a1b-8c9d-0e1f2a3b4c5d",
          title: "Весна",
          description: null,
          poems: [{ id: "30000000-0000-4000-8000-000000000053", title: "Первый снег" }],
        },
      ],
    });

    render(await PublicCollectionsSection({ authorId: Promise.resolve(AUTHOR_ID) }));

    expect(screen.getByRole("link", { name: "Весна" })).toHaveClass("font-display");
    expect(screen.getByRole("link", { name: "Первый снег" })).toHaveClass("font-display");
  });
});
