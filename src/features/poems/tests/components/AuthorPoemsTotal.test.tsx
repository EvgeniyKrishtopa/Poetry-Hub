import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AuthorPoemsTotal } from "../../components/AuthorPoemsTotal/AuthorPoemsTotal";
import { listAuthorPoems } from "../../dal/author-poems";
import type { Poem } from "../../model/poem.types";
import { FIXTURE_AUTHOR_ID, NIGHT_STATION } from "../poem-fixtures";

vi.mock("../../dal/author-poems", () => ({ listAuthorPoems: vi.fn() }));

const COLLECTION_ID = "5d4c3b2a-1f0e-4d9c-8b7a-6f5e4d3c2b1a";
const COLLECTED_COUNT = 9;
const FREE_COUNT = 3;

function poems(count: number, collectionId: string | null): Poem[] {
  return Array.from({ length: count }, (_, index) => ({
    ...NIGHT_STATION,
    id: `${collectionId ?? "free"}-${index}`,
    collectionId,
  }));
}

async function renderTotal() {
  return render(await AuthorPoemsTotal({ authorId: Promise.resolve(FIXTURE_AUTHOR_ID) }));
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("AuthorPoemsTotal", () => {
  // implements FR-3 of collapsible-collections-and-polish
  // It reads the poems alone, so an author whose collections can't be read gets the same line.
  it("counts the poems in collections and the free ones together, from the poems read alone", async () => {
    const collected = poems(COLLECTED_COUNT, COLLECTION_ID);
    const free = poems(FREE_COUNT, null);
    vi.mocked(listAuthorPoems).mockResolvedValue({ ok: true, poems: [...collected, ...free] });

    const { container } = await renderTotal();

    expect(listAuthorPoems).toHaveBeenCalledExactlyOnceWith(FIXTURE_AUTHOR_ID);
    expect(screen.getByText("Всего произведений: 12")).toHaveClass("text-sm", "text-muted");
    expect(container.firstElementChild).toHaveAttribute("lang", "ru");
  });

  // implements FR-3 of collapsible-collections-and-polish
  it("renders nothing when the author has no poems", async () => {
    vi.mocked(listAuthorPoems).mockResolvedValue({ ok: true, poems: [] });

    const { container } = await renderTotal();

    expect(container).toBeEmptyDOMElement();
  });

  // implements FR-3 of collapsible-collections-and-polish
  it("renders nothing when the poems can't be read", async () => {
    vi.mocked(listAuthorPoems).mockResolvedValue({ ok: false, reason: "unavailable" });

    const { container } = await renderTotal();

    expect(container).toBeEmptyDOMElement();
  });
});
