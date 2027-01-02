import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PublicCollectionsSection } from "../../components/PublicCollectionsSection/PublicCollectionsSection";
import { listAuthorCollections } from "../../dal/public-collections";
import type { PublicCollection } from "../../model/public-collections.types";

vi.mock("../../dal/public-collections", () => ({ listAuthorCollections: vi.fn() }));

const AUTHOR_ID = "8f14e45f-ceea-4e67-a1b2-3c4d5e6f7a8b";

const SPRING: PublicCollection = {
  id: "7a6b5c4d-3e2f-4a1b-8c9d-0e1f2a3b4c5d",
  title: "Весна",
  description: "Стихи о весне",
  poems: [{ id: "30000000-0000-4000-8000-000000000053", title: "Первый снег" }],
};

const AUTUMN: PublicCollection = {
  id: "5d4c3b2a-1f0e-4d9c-8b7a-6f5e4d3c2b1a",
  title: "Осенний цикл",
  description: null,
  poems: [
    { id: "30000000-0000-4000-8000-000000000052", title: "Ночной вокзал" },
    { id: "30000000-0000-4000-8000-000000000051", title: "Осенний сад" },
  ],
};

const COLLECTION_IDS = [SPRING.id, AUTUMN.id, "1c2b3a4d-5e6f-4a7b-8c9d-0a1b2c3d4e5f"] as const;

/** A collection of `count` poems. */
function collectionOf(id: string, title: string, count: number): PublicCollection {
  const poems = Array.from({ length: count }, (_, index) => ({ id: `${id}-${index}`, title: `${title} ${index}` }));
  return { id, title, description: null, poems };
}

async function renderSection() {
  return render(await PublicCollectionsSection({ authorId: Promise.resolve(AUTHOR_ID) }));
}

/** The button that opens a collection, by its accessible name. Testing Library gives `summary` no role of its own. */
function toggleOf(collectionTitle: string): HTMLElement {
  const label = screen.getByText(`Произведения сборника «${collectionTitle}»`);
  const toggle = label.closest("summary");
  if (toggle === null) throw new Error(`no button for ${collectionTitle}`);
  return toggle;
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("PublicCollectionsSection", () => {
  // implements FR-2, NFR-6 of public-collections
  it("lists each collection with its poems nested in the item, in order, with their hrefs", async () => {
    vi.mocked(listAuthorCollections).mockResolvedValue({ ok: true, collections: [SPRING, AUTUMN] });

    const { container } = await renderSection();

    expect(listAuthorCollections).toHaveBeenCalledWith(AUTHOR_ID);
    expect(container.firstElementChild).toHaveAttribute("lang", "ru");
    expect(screen.getByRole("heading", { level: 2, name: "Сборники произведений" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();

    const [outerList] = screen.getAllByRole("list");
    const items = Array.from(outerList.children).map((item) => within(item as HTMLElement));
    expect(items).toHaveLength(2);

    const [springItem, autumnItem] = items;
    expect(springItem.getByRole("link", { name: "Весна" })).toHaveAttribute(
      "href",
      `/authors/${AUTHOR_ID}/collections/${SPRING.id}`,
    );
    const springPoems = within(springItem.getByRole("list")).getAllByRole("link");
    expect(springPoems.map((link) => link.getAttribute("href"))).toEqual([
      `/authors/${AUTHOR_ID}/poems/${SPRING.poems[0].id}`,
    ]);

    expect(autumnItem.getByRole("link", { name: "Осенний цикл" })).toHaveAttribute(
      "href",
      `/authors/${AUTHOR_ID}/collections/${AUTUMN.id}`,
    );
    const autumnPoems = within(autumnItem.getByRole("list")).getAllByRole("link");
    expect(autumnPoems.map((link) => link.textContent)).toEqual(["Ночной вокзал", "Осенний сад"]);
    expect(autumnPoems.map((link) => link.getAttribute("href"))).toEqual([
      `/authors/${AUTHOR_ID}/poems/${AUTUMN.poems[0].id}`,
      `/authors/${AUTHOR_ID}/poems/${AUTUMN.poems[1].id}`,
    ]);
  });

  // implements FR-2 of public-collections
  // implements FR-2, FR-3 of collapsible-collections-and-polish
  it("shows the title, the count, the button, and the poems, and no description or date", async () => {
    vi.mocked(listAuthorCollections).mockResolvedValue({ ok: true, collections: [SPRING] });

    await renderSection();

    const [item] = Array.from(screen.getAllByRole("list")[0].children);
    expect(item.textContent).toBe("Весна1 произведениеПроизведения сборника «Весна»Первый снег");
  });

  // implements FR-2 of collapsible-collections-and-polish
  it("shows every collection closed: both titles, and no poem of either", async () => {
    vi.mocked(listAuthorCollections).mockResolvedValue({ ok: true, collections: [SPRING, AUTUMN] });

    await renderSection();

    expect(screen.getByText("Весна")).toBeVisible();
    expect(screen.getByText("Осенний цикл")).toBeVisible();
    for (const poem of [...SPRING.poems, ...AUTUMN.poems]) expect(screen.getByText(poem.title)).not.toBeVisible();
  });

  // implements FR-2 of collapsible-collections-and-polish
  it("opens and closes one collection by its button and leaves the other closed", async () => {
    const user = userEvent.setup();
    vi.mocked(listAuthorCollections).mockResolvedValue({ ok: true, collections: [SPRING, AUTUMN] });
    await renderSection();
    const springPoem = screen.getByText("Первый снег");
    const autumnPoem = screen.getByText("Осенний сад");

    await user.click(toggleOf("Весна"));
    expect(springPoem).toBeVisible();
    expect(autumnPoem).not.toBeVisible();

    await user.click(toggleOf("Весна"));
    expect(springPoem).not.toBeVisible();
  });

  // implements FR-2, NFR-4 of collapsible-collections-and-polish
  it("names the button after the collection, hides the arrow from a screen reader, and keeps the title link outside", async () => {
    vi.mocked(listAuthorCollections).mockResolvedValue({ ok: true, collections: [SPRING] });

    await renderSection();

    const toggle = toggleOf("Весна");
    expect(toggle.textContent).toBe("Произведения сборника «Весна»");
    expect(toggle.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    // The browser gives Enter, Space and the open state to a `summary` that is the first child of its `details`.
    expect(toggle.parentElement?.tagName).toBe("DETAILS");
    expect(toggle.parentElement?.firstElementChild).toBe(toggle);
    expect(screen.getByRole("link", { name: "Весна" }).closest("details")).toBeNull();
  });

  // implements FR-2, FR-3 of collapsible-collections-and-polish
  // The styles test reads the stylesheet alone; this one ties its rules to the markup.
  it("puts the classes that place the count and turn the arrow on the row, the title, and the button", async () => {
    vi.mocked(listAuthorCollections).mockResolvedValue({ ok: true, collections: [SPRING] });

    await renderSection();

    const title = screen.getByRole("link", { name: "Весна" });
    expect(title).toHaveClass("title");
    expect(title.parentElement).toHaveClass("row");
    const toggle = toggleOf("Весна");
    expect(toggle).toHaveClass("toggle");
    expect(toggle.parentElement).toHaveClass("poems");
    expect(toggle.querySelector("svg")).toHaveClass("arrow");
  });

  // implements FR-3 of collapsible-collections-and-polish
  it("shows each collection's number of poems after its title, in the right word form", async () => {
    const [firstId, secondId, thirdId] = COLLECTION_IDS;
    vi.mocked(listAuthorCollections).mockResolvedValue({
      ok: true,
      collections: [
        collectionOf(firstId, "Письма", 1),
        collectionOf(secondId, "Весна", 3),
        collectionOf(thirdId, "Зимние тетради", 5),
      ],
    });

    await renderSection();

    const countAfter = (title: string) => screen.getByRole("link", { name: title }).nextElementSibling;
    expect(countAfter("Письма")).toHaveTextContent("1 произведение");
    expect(countAfter("Весна")).toHaveTextContent("3 произведения");
    expect(countAfter("Зимние тетради")).toHaveTextContent("5 произведений");
    expect(countAfter("Весна")).toHaveClass("count", "text-sm", "text-muted");
  });

  // implements FR-5 of collapsible-collections-and-polish
  it("puts the lines on the list and its collections, and none between poems", async () => {
    vi.mocked(listAuthorCollections).mockResolvedValue({ ok: true, collections: [AUTUMN] });

    await renderSection();

    const [outerList] = screen.getAllByRole("list");
    expect(outerList).toHaveClass("list");
    expect(outerList.firstElementChild).toHaveClass("collection");
    const poemItem = screen.getByText("Осенний сад").closest("li");
    expect(poemItem?.className).toBe("");
  });

  // implements NFR-6 of public-collections
  it("gives every link a visible focus outline", async () => {
    vi.mocked(listAuthorCollections).mockResolvedValue({ ok: true, collections: [SPRING] });

    await renderSection();

    for (const link of screen.getAllByRole("link")) {
      expect(link).toHaveClass("focus-visible:outline-2", "focus-visible:outline-accent");
    }
  });

  // implements FR-2 of public-collections
  it("renders nothing when the author has no visible collection", async () => {
    vi.mocked(listAuthorCollections).mockResolvedValue({ ok: true, collections: [] });

    const { container } = await renderSection();

    expect(container).toBeEmptyDOMElement();
  });

  // implements FR-4 of public-collections
  it("shows the heading and the muted unavailable text, and no list, when the collections can't be read but a poem is collected", async () => {
    vi.mocked(listAuthorCollections).mockResolvedValue({
      ok: false,
      reason: "collections-unavailable",
      hasCollectedPoems: true,
    });

    await renderSection();

    expect(screen.getByRole("heading", { level: 2, name: "Сборники произведений" })).toBeInTheDocument();
    expect(screen.getByText("Сборники сейчас недоступны.")).toHaveClass("text-muted");
    expect(screen.queryByRole("list")).toBeNull();
  });

  // implements FR-4 of public-collections
  it("renders nothing when the collections can't be read and no poem is collected", async () => {
    vi.mocked(listAuthorCollections).mockResolvedValue({
      ok: false,
      reason: "collections-unavailable",
      hasCollectedPoems: false,
    });

    const { container } = await renderSection();

    expect(container).toBeEmptyDOMElement();
  });

  // implements FR-4 of public-collections
  it("renders nothing when the poems can't be read", async () => {
    vi.mocked(listAuthorCollections).mockResolvedValue({ ok: false, reason: "poems-unavailable" });

    const { container } = await renderSection();

    expect(container).toBeEmptyDOMElement();
  });
});
