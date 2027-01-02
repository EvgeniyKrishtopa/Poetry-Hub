import { render, screen } from "@testing-library/react";
import { Suspense, type ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { requireSession } from "@/features/auth";

import { CollectionContent } from "../../components/CollectionContent/CollectionContent";
import type { CollectionContentProps } from "../../components/CollectionContent/CollectionContent.types";
import { CollectionPage } from "../../components/CollectionPage/CollectionPage";
import { CollectionPageSkeleton } from "../../components/CollectionPageSkeleton/CollectionPageSkeleton";
import { EditCollectionButton } from "../../components/EditCollectionButton/EditCollectionButton";
import { getCollectionPoemChoices, listCollectedPoems } from "../../dal/collection-poems";
import { getOwnCollection } from "../../dal/own-collections";
import type { CollectedPoem, CollectionPoemChoice, OwnCollection } from "../../model/collection-management.types";

vi.mock("@/features/auth", () => ({ requireSession: vi.fn() }));
vi.mock("../../dal/own-collections", () => ({ getOwnCollection: vi.fn() }));
vi.mock("../../dal/collection-poems", () => ({ getCollectionPoemChoices: vi.fn(), listCollectedPoems: vi.fn() }));
vi.mock("../../actions/delete-collection.actions", () => ({ deleteCollectionAction: vi.fn() }));
vi.mock("../../actions/check-collection-poems.actions", () => ({ checkCollectionPoemsAction: vi.fn() }));
vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

const USER_ID = "2b3c4d5e-6f70-4a1b-9c2d-3e4f5a6b7c8d";
const COLLECTION_ID = "40000000-0000-4000-8000-000000000031";
const COLLECTION: OwnCollection = { id: COLLECTION_ID, title: "Осенний цикл", description: "Стихи октября" };
const IN_COLLECTION: CollectionPoemChoice = {
  id: "50000000-0000-4000-8000-000000000002",
  title: "Ночной вокзал",
  selected: true,
};
const FREE: CollectionPoemChoice = { id: "50000000-0000-4000-8000-000000000001", title: "Осенний сад", selected: false };
const OTHER_COLLECTION_ID = "40000000-0000-4000-8000-000000000032";
const OWN_POEM: CollectedPoem = { collectionId: COLLECTION_ID, id: IN_COLLECTION.id, title: IN_COLLECTION.title };
const OWN_SECOND_POEM: CollectedPoem = {
  collectionId: COLLECTION_ID,
  id: "50000000-0000-4000-8000-000000000003",
  title: "Метель",
};
const OTHER_COLLECTIONS_POEM: CollectedPoem = {
  collectionId: OTHER_COLLECTION_ID,
  id: "50000000-0000-4000-8000-000000000004",
  title: "Туман",
};
const MANAGE_NAME = "Произведения сборника";

/** Stands for the list the route passes: the poems' titles as they come. */
const renderPoems = vi.fn<CollectionContentProps["renderPoems"]>(({ poems }) => (
  <ul aria-label="poems">
    {poems.map((poem) => (
      <li key={poem.id}>{poem.title}</li>
    ))}
  </ul>
));

function content() {
  return CollectionContent({ collectionId: Promise.resolve(COLLECTION_ID), renderPoems });
}

async function renderContent() {
  const element = await content();
  return render(element);
}

/** The line right under the title. */
function summary(): Element | null {
  return screen.getByRole("heading", { level: 1 }).nextElementSibling;
}

/** The description's paragraphs: not the line under the title, and not the closed delete dialog's text. */
function paragraphs(): HTMLParagraphElement[] {
  return Array.from(document.querySelectorAll("p")).filter(
    (paragraph) => paragraph.closest("dialog") === null && paragraph !== summary(),
  );
}

const shownPoems = () => screen.getAllByRole("listitem").map((item) => item.textContent);

beforeEach(() => {
  vi.mocked(requireSession).mockResolvedValue({ state: "signed-in", userId: USER_ID, aal: "aal1", amr: [] });
  vi.mocked(getOwnCollection).mockResolvedValue({ ok: true, collection: COLLECTION });
  vi.mocked(getCollectionPoemChoices).mockResolvedValue({ ok: true, choices: [] });
  vi.mocked(listCollectedPoems).mockResolvedValue({ ok: true, poems: [] });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("CollectionContent", () => {
  // implements FR-7 of long-title-overflow
  it("balances the lines of the title heading and keeps the whole title", async () => {
    const longTitle = "Очень длинное название сборника ".repeat(3).trim();
    vi.mocked(getOwnCollection).mockResolvedValue({ ok: true, collection: { ...COLLECTION, title: longTitle } });

    await renderContent();

    expect(screen.getByRole("heading", { level: 1, name: longTitle })).toHaveClass("text-balance");
  });

  // implements FR-6 of add-poem-collections
  it("shows the title as the page heading, the description, then the edit link before the delete button", async () => {
    await renderContent();

    expect(getOwnCollection).toHaveBeenCalledExactlyOnceWith(COLLECTION_ID);
    expect(screen.getByRole("heading", { level: 1, name: "Осенний цикл" })).toBeInTheDocument();
    expect(paragraphs().map((paragraph) => paragraph.textContent)).toEqual(["Стихи октября"]);
    const edit = screen.getByRole("link", { name: "Редактировать сборник" });
    const remove = screen.getByRole("button", { name: "Удалить сборник" });
    expect(edit).toHaveAttribute("href", `/account/poems/collections/${COLLECTION_ID}/edit`);
    expect(edit.compareDocumentPosition(remove) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(edit.parentElement).toBe(remove.parentElement);
    expect(edit.parentElement).toHaveClass("flex-wrap", "gap-2");
  });

  // implements FR-6 of add-poem-collections
  it("splits the description into paragraphs at blank lines and keeps a single line break inside one", async () => {
    vi.mocked(getOwnCollection).mockResolvedValue({
      ok: true,
      collection: { ...COLLECTION, description: "Стихи октября\nи ноября\n\nБез посвящений" },
    });

    await renderContent();

    const shown = paragraphs();
    expect(shown.map((paragraph) => paragraph.textContent)).toEqual(["Стихи октября\nи ноября", "Без посвящений"]);
    for (const paragraph of shown) expect(paragraph).toHaveClass("whitespace-pre-line");
  });

  // implements FR-6 of add-poem-collections
  it("renders no paragraph for a collection without a description", async () => {
    vi.mocked(getOwnCollection).mockResolvedValue({ ok: true, collection: { ...COLLECTION, description: null } });

    await renderContent();

    expect(paragraphs()).toEqual([]);
    expect(screen.getByRole("heading", { level: 1, name: "Осенний цикл" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Редактировать сборник" })).toBeInTheDocument();
  });

  // implements FR-6 of add-poem-collections
  it("renders the 404 page for a collection that isn't the author's own", async () => {
    vi.mocked(getOwnCollection).mockResolvedValue({ ok: false, reason: "not-found" });

    await expect(content()).rejects.toThrow("NEXT_NOT_FOUND");
  });

  // implements FR-6 of add-poem-collections
  it("throws to the error screen when the collection can't be read", async () => {
    vi.mocked(getOwnCollection).mockResolvedValue({ ok: false, reason: "unavailable" });

    await expect(content()).rejects.toThrow(
      "Collection page unavailable",
    );
  });

  // implements FR-3 of collapsible-collections-and-polish
  it.each([
    [0, "Сборник · 0 произведений"],
    [5, "Сборник · 5 произведений"],
  ])("says under the title that it is a collection of %i poems", async (count, text) => {
    const poems = Array.from({ length: count }, (_, index) => ({ ...OWN_POEM, id: `poem-${index}` }));
    vi.mocked(listCollectedPoems).mockResolvedValue({ ok: true, poems: [...poems, OTHER_COLLECTIONS_POEM] });

    await renderContent();

    expect(summary()).toHaveTextContent(text);
    expect(summary()).toHaveClass("text-sm", "text-muted");
  });

  // implements FR-2 of add-poems-to-collections
  it("shows neither the poems heading nor the manage button when there is nothing to manage", async () => {
    await renderContent();

    expect(getCollectionPoemChoices).toHaveBeenCalledExactlyOnceWith(COLLECTION_ID);
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
    expect(screen.queryByRole("button", { name: MANAGE_NAME })).toBeNull();
    expect(screen.getByRole("link", { name: "Редактировать сборник" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Удалить сборник" })).toBeInTheDocument();
  });

  // implements FR-2 of add-poems-to-collections
  it("lists only the collection's own poems between the description and the row, with the manage button", async () => {
    vi.mocked(getCollectionPoemChoices).mockResolvedValue({ ok: true, choices: [IN_COLLECTION, FREE] });
    vi.mocked(listCollectedPoems).mockResolvedValue({ ok: true, poems: [OTHER_COLLECTIONS_POEM, OWN_POEM] });

    await renderContent();

    const heading = screen.getByRole("heading", { level: 2, name: "Произведения" });
    expect(shownPoems()).toEqual(["Ночной вокзал"]);
    const poem = screen.getByText("Ночной вокзал");
    const [description] = paragraphs();
    const edit = screen.getByRole("link", { name: "Редактировать сборник" });
    expect((description as Node).compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(poem.compareDocumentPosition(edit) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("button", { name: MANAGE_NAME }).parentElement).toBe(edit.parentElement);
  });

  // implements FR-9 of drag-and-drop-ordering
  it("lists the collection's poems in the order of the stored read, not the checklist's newest-first order", async () => {
    vi.mocked(getCollectionPoemChoices).mockResolvedValue({
      ok: true,
      choices: [{ ...OWN_POEM, selected: true }, { ...OWN_SECOND_POEM, selected: true }],
    });
    vi.mocked(listCollectedPoems).mockResolvedValue({ ok: true, poems: [OWN_SECOND_POEM, OTHER_COLLECTIONS_POEM, OWN_POEM] });

    await renderContent();

    expect(shownPoems()).toEqual(["Метель", "Ночной вокзал"]);
  });

  // implements FR-2 of add-poems-to-collections
  it("shows the manage button but no poems heading for an empty collection while a free poem exists", async () => {
    vi.mocked(getCollectionPoemChoices).mockResolvedValue({ ok: true, choices: [FREE] });

    await renderContent();

    expect(screen.getByRole("button", { name: MANAGE_NAME })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2 })).toBeNull();
  });

  // implements FR-2 of add-poems-to-collections
  it("throws to the error screen when the collection's poems can't be read", async () => {
    vi.mocked(getCollectionPoemChoices).mockResolvedValue({ ok: false });

    await expect(content()).rejects.toThrow(
      "Collection poems unavailable",
    );
  });

  // implements FR-9 of drag-and-drop-ordering
  it("throws to the error screen when the collected poems can't be read", async () => {
    vi.mocked(listCollectedPoems).mockResolvedValue({ ok: false });

    await expect(content()).rejects.toThrow(
      "Collection poems unavailable",
    );
  });

  // implements FR-2 of add-poems-to-collections
  it("reads no poems for a collection that isn't the author's own", async () => {
    vi.mocked(getOwnCollection).mockResolvedValue({ ok: false, reason: "not-found" });

    await expect(content()).rejects.toThrow("NEXT_NOT_FOUND");
    expect(getCollectionPoemChoices).not.toHaveBeenCalled();
    expect(listCollectedPoems).not.toHaveBeenCalled();
  });

  // implements FR-16 of add-poem-collections
  it("checks the session before reading the collection", async () => {
    await renderContent();

    expect(requireSession).toHaveBeenCalledTimes(1);
    expect(vi.mocked(requireSession).mock.invocationCallOrder[0]).toBeLessThan(
      vi.mocked(getOwnCollection).mock.invocationCallOrder[0] ?? 0,
    );
  });

  // implements FR-16 of add-poem-collections
  it("reads nothing when the session gate redirects", async () => {
    const redirect = new Error("NEXT_REDIRECT");
    vi.mocked(requireSession).mockRejectedValue(redirect);

    await expect(content()).rejects.toBe(redirect);
    expect(getOwnCollection).not.toHaveBeenCalled();
  });

  // implements FR-16 of add-poem-collections
  it("shows the session-unavailable alert and reads nothing when the session can't be checked", async () => {
    vi.mocked(requireSession).mockResolvedValue({ state: "unknown" });

    await renderContent();

    expect(screen.getByRole("alert")).toHaveTextContent("Сервис временно недоступен. Попробуйте позже.");
    expect(getOwnCollection).not.toHaveBeenCalled();
    expect(screen.queryByRole("heading")).toBeNull();
  });
});

describe("EditCollectionButton", () => {
  // implements FR-6 of add-poem-collections
  // implements FR-8 of vintage-design-upgrade (interaction-styling)
  it("is an outline link «Редактировать сборник» to the collection's edit page", () => {
    render(<EditCollectionButton collectionId={COLLECTION_ID} />);

    const link = screen.getByRole("link", { name: "Редактировать сборник" });
    expect(link).toHaveAttribute("href", `/account/poems/collections/${COLLECTION_ID}/edit`);
    expect(link).toHaveClass("outline");
  });
});

describe("CollectionPage", () => {
  // implements FR-6, NFR-8 of add-poem-collections
  it("streams the collection behind its skeleton, on a lang=ru root", () => {
    const collectionId = Promise.resolve(COLLECTION_ID);
    const element = CollectionPage({ collectionId, renderPoems }) as ReactElement<{
      lang: string;
      children: ReactElement<{ fallback: ReactElement; children: ReactElement<CollectionContentProps> }>;
    }>;

    expect(element.props.lang).toBe("ru");
    const boundary = element.props.children;
    expect(boundary.type).toBe(Suspense);
    expect(boundary.props.fallback.type).toBe(CollectionPageSkeleton);
    expect(boundary.props.children.type).toBe(CollectionContent);
    expect(boundary.props.children.props).toEqual({ collectionId, renderPoems });
  });
});

describe("CollectionPageSkeleton", () => {
  // implements FR-6 of add-poem-collections
  it("announces loading and draws bars for the title, the line under it, the description, the poems and the buttons", () => {
    const { container } = render(<CollectionPageSkeleton />);

    expect(screen.getByRole("status")).toHaveTextContent("Загрузка…");
    const blocks = [...container.querySelectorAll('[aria-hidden="true"]')];
    const barsPerBlock = blocks.map((block) => block.querySelectorAll("[data-skeleton]").length);
    expect(barsPerBlock).toEqual([2, 2, 7, 2]);
  });

  // implements FR-6 of collapsible-collections-and-polish
  it("starts each poem's placeholder with one for its handle", () => {
    const { container } = render(<CollectionPageSkeleton />);

    const rows = [...container.querySelectorAll("[data-skeleton-row]")];
    expect(rows).toHaveLength(3);
    for (const row of rows) {
      expect(row.children).toHaveLength(2);
      expect(row.firstElementChild).toHaveClass("size-8");
    }
  });
});
