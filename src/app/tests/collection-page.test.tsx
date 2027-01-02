import { act, render, screen } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import type { ComponentProps, ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { requireSession } from "@/features/auth";
import { CollectionPage } from "@/features/collection-management";
import { type ConnectionStatus, useConnectionStatus } from "@/shared/lib/network/use-connection-status";

import CollectionRoutePage from "../(authorized)/account/poems/collections/[collectionId]/page";

// The collection's page with the ordering list in its slot, as the route composes them: neither feature may know the
// other, so the two are tested together here. Only their reads and actions are replaced. The stored poems of the next
// render stand for what another tab left in the database.

interface StoredPoem {
  readonly collectionId: string;
  readonly id: string;
  readonly title: string;
}

/** What `CollectionPage` renders: its root, the boundary inside, and the async content inside that. */
type ContentElement = ReactElement<object, (props: object) => Promise<ReactElement>>;
type PageElement = ReactElement<{ readonly children: ReactElement<{ readonly children: ContentElement }> }>;

const { getOwnCollection, getCollectionPoemChoices, listCollectedPoems, movePoemAction } = vi.hoisted(() => ({
  getOwnCollection: vi.fn(),
  getCollectionPoemChoices: vi.fn(),
  listCollectedPoems: vi.fn(),
  movePoemAction: vi.fn(),
}));

vi.mock("@/features/auth", () => ({ requireSession: vi.fn() }));
vi.mock("@/features/collection-management/dal/own-collections", () => ({
  getOwnCollection,
  getOwnCollectionTitle: vi.fn(),
}));
vi.mock("@/features/collection-management/dal/collection-poems", () => ({
  getCollectionPoemChoices,
  listCollectedPoems,
}));
vi.mock("@/features/work-ordering/actions/move-poem.actions", () => ({ movePoemAction }));
vi.mock("@/shared/lib/network/use-connection-status", () => ({ useConnectionStatus: vi.fn() }));
vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
}));

const COLLECTION_ID = "40000000-0000-4000-8000-000000000031";
const OFFLINE_TEXT = "Нет подключения к интернету. Сохранение станет доступно, когда связь восстановится.";
const STALE_TEXT = "Список изменился в другой вкладке. Мы обновили его — попробуйте ещё раз.";

const POEMS: readonly StoredPoem[] = ["А", "Б", "В"].map((title) => ({
  collectionId: COLLECTION_ID,
  id: `poem-${title}`,
  title,
}));

function setConnection(status: ConnectionStatus) {
  vi.mocked(useConnectionStatus).mockReturnValue(status);
}

function setStoredPoems(poems: readonly StoredPoem[]) {
  listCollectedPoems.mockResolvedValue({ ok: true, poems });
}

/** The route's page, down to the content its boundary streams: a test can't render an async component itself. */
async function routeContent(): Promise<ReactElement> {
  const route = CollectionRoutePage({
    params: Promise.resolve({ collectionId: COLLECTION_ID }),
    searchParams: Promise.resolve({}),
  }) as ReactElement<{ readonly children: ReactElement<ComponentProps<typeof CollectionPage>> }>;
  const { props } = route.props.children;
  const page = CollectionPage(props) as PageElement;
  const boundary = page.props.children;
  const content = boundary.props.children;
  return content.type(content.props);
}

async function renderPage() {
  const content = await routeContent();
  const view = render(content);

  /** What the server's refresh does after an answer. */
  async function refresh() {
    const refreshed = await routeContent();
    view.rerender(refreshed);
  }

  return { refresh };
}

const handle = (title: string) => screen.getByRole("button", { name: `Переместить произведение «${title}»` });

async function moveLastPoemUp(user: UserEvent) {
  handle("В").focus();
  await user.keyboard(" ");
  // The library listens for the arrows one tick after Space.
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
  await user.keyboard("{ArrowUp}");
  await user.keyboard(" ");
}

beforeEach(() => {
  vi.clearAllMocks();
  setConnection("online");
  setStoredPoems(POEMS);
  vi.mocked(requireSession).mockResolvedValue({
    state: "signed-in",
    userId: "2b3c4d5e-6f70-4a1b-9c2d-3e4f5a6b7c8d",
    aal: "aal1",
    amr: [],
  });
  getOwnCollection.mockResolvedValue({
    ok: true,
    collection: { id: COLLECTION_ID, title: "Осень", description: null },
  });
  getCollectionPoemChoices.mockResolvedValue({ ok: true, choices: [] });
});

describe("/account/poems/collections/[collectionId] page", () => {
  // implements FR-6, NFR-3 of collapsible-collections-and-polish
  it("sends a move with this collection as both ends", async () => {
    const user = userEvent.setup();
    movePoemAction.mockResolvedValue({ data: { ok: true } });
    await renderPage();

    await moveLastPoemUp(user);

    const collection = { kind: "collection", collectionId: COLLECTION_ID };
    const move = { poemId: "poem-В", from: collection, to: collection, toIndex: 1 };
    expect(movePoemAction).toHaveBeenCalledExactlyOnceWith(move);
  });

  // implements FR-6 of collapsible-collections-and-polish
  it("disables every handle while offline and shows exactly one notice", async () => {
    setConnection("offline");
    await renderPage();

    for (const title of ["А", "Б", "В"]) expect(handle(title)).toBeDisabled();
    // The closed delete dialog holds a notice of its own, seen only while the dialog is open (FR-14).
    const notices = screen.getAllByText(OFFLINE_TEXT).filter((notice) => notice.closest("dialog") === null);
    expect(notices).toHaveLength(1);
  });

  // implements FR-6 of collapsible-collections-and-polish
  it("keeps the alert, with focus, where the heading and the list were when every poem left in another tab", async () => {
    const user = userEvent.setup();
    let answerMove: (answer: unknown) => void = () => undefined;
    const answer = new Promise((resolve) => {
      answerMove = resolve;
    });
    movePoemAction.mockReturnValue(answer);
    const page = await renderPage();

    await moveLastPoemUp(user);
    setStoredPoems([]);
    await page.refresh();
    await act(async () => answerMove({ data: { ok: false, reason: "stale" } }));

    expect(screen.queryByRole("heading", { level: 2, name: "Произведения" })).toBeNull();
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.getByText("Сборник · 0 произведений")).toBeInTheDocument();
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(STALE_TEXT);
    expect(alert.parentElement).toHaveFocus();
  });

  // implements FR-6 of collapsible-collections-and-polish
  it("ends in the 404 page when the refresh finds the collection deleted in another tab", async () => {
    const page = await renderPage();
    getOwnCollection.mockResolvedValue({ ok: false, reason: "not-found" });

    await expect(page.refresh()).rejects.toThrow("NEXT_NOT_FOUND");
  });

  // implements FR-6 of collapsible-collections-and-polish
  it("leaves no element with content between the title and the buttons of an empty collection", async () => {
    setStoredPoems([]);
    await renderPage();

    const title = screen.getByRole("heading", { level: 1 }).parentElement;
    const wrapper = title?.nextElementSibling;
    expect(wrapper).toBeEmptyDOMElement();
    expect(wrapper).toHaveClass("empty:hidden");
    expect(wrapper?.nextElementSibling).toContainElement(screen.getByRole("link", { name: "Редактировать сборник" }));
  });
});
