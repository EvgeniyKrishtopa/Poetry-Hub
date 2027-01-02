import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { type ConnectionStatus, useConnectionStatus } from "@/shared/lib/network/use-connection-status";

import { moveCollectionAction } from "../../actions/move-collection.actions";
import { movePoemAction } from "../../actions/move-poem.actions";
import { SortableWorkBoard } from "../../components/SortableWorkBoard/SortableWorkBoard";
import { arrangeDrop } from "../../model/arrange-drop";
import type { Arrangement, Drop } from "../../model/work-ordering.types";
import { BOARD } from "../model/board-fixtures";

import {
  collectionHandle,
  collectionItem,
  collectionList,
  collectionToggle,
  deferred,
  letGo,
  lift,
  liveRegion,
  poemAnswer,
  poemHandle,
  type PoemResponse,
  press,
  queryCollectionList,
  queryCollectionToggle,
  renderBoard,
  titlesIn,
} from "./work-board-helpers";

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace: vi.fn(), refresh: vi.fn() }) }));
vi.mock("../../actions/move-poem.actions", () => ({ movePoemAction: vi.fn() }));
vi.mock("../../actions/move-collection.actions", () => ({ moveCollectionAction: vi.fn() }));
vi.mock("@/shared/lib/network/use-connection-status", () => ({ useConnectionStatus: vi.fn() }));

const FAILED_TEXT = "Не удалось сохранить порядок. Попробуйте ещё раз.";

const AUTUMN = { kind: "collection", collectionId: "autumn" } as const;
const WINTER = { kind: "collection", collectionId: "winter" } as const;
const EMPTY = { kind: "collection", collectionId: "empty" } as const;
const FREE = { kind: "free" } as const;

function setConnection(status: ConnectionStatus) {
  vi.mocked(useConnectionStatus).mockReturnValue(status);
}

/** The stored board after `drops`, as the page's refresh brings it. */
function storedAfter(arrangement: Arrangement, ...drops: readonly Drop[]): Arrangement {
  return drops.reduce(arrangeDrop, arrangement);
}

/** Holds the next move's answer back until the test sends it. */
function holdNextAnswer() {
  const answer = deferred<PoemResponse>();
  vi.mocked(movePoemAction).mockReturnValueOnce(answer.promise);
  return answer;
}

const countOf = (title: string) => screen.getByRole("link", { name: title }).nextElementSibling;
const expandedOf = (title: string) => collectionToggle(title).getAttribute("aria-expanded");

beforeEach(() => {
  setConnection("online");
});

afterEach(() => {
  letGo();
  vi.clearAllMocks();
});

describe("SortableWorkBoard with closed collections", () => {
  // implements FR-4 of collapsible-collections-and-polish
  it("shows every collection closed at first, and no button on an empty one", () => {
    renderBoard();

    expect(expandedOf("Осень")).toBe("false");
    expect(expandedOf("Зима")).toBe("false");
    expect(queryCollectionToggle("Пустой")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "А" })).not.toBeInTheDocument();
    expect(queryCollectionList("Осень")).toBeNull();
    expect(poemHandle("Д")).toBeInTheDocument();
  });

  // implements FR-4, NFR-4 of collapsible-collections-and-polish
  it("opens and closes one collection by its button, by mouse and keyboard, and leaves the others alone", async () => {
    const user = userEvent.setup();
    renderBoard();

    await user.click(collectionToggle("Осень"));
    expect(expandedOf("Осень")).toBe("true");
    expect(titlesIn(collectionList("Осень"))).toEqual(["А", "Б", "В"]);
    expect(expandedOf("Зима")).toBe("false");

    await user.keyboard("{Enter}");
    expect(expandedOf("Осень")).toBe("false");
    expect(queryCollectionList("Осень")).toBeNull();

    await user.keyboard(" ");
    expect(expandedOf("Осень")).toBe("true");
  });

  // implements NFR-4 of collapsible-collections-and-polish
  it("puts the handle, the title and the button in this order, and hides the arrow from a screen reader", () => {
    renderBoard();

    const row = within(collectionItem("Осень"));
    const controls = [row.getAllByRole("button")[0], row.getByRole("link"), row.getAllByRole("button")[1]];

    expect(controls).toEqual([collectionHandle("Осень"), screen.getByRole("link", { name: "Осень" }), collectionToggle("Осень")]);
    expect(controls.map((control) => [...(control?.parentElement?.children ?? [])].indexOf(control as Element))).toEqual([0, 1, 3]);
    expect(collectionToggle("Осень").querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });

  // implements FR-3, FR-4, FR-5 of collapsible-collections-and-polish
  // The styles tests read the stylesheets alone; this one ties their rules to the markup.
  it("puts the classes that place the count, draw the lines and turn the arrow on the markup", async () => {
    const user = userEvent.setup();
    renderBoard();
    await user.click(collectionToggle("Осень"));

    const item = collectionItem("Осень");
    expect(item).toHaveClass("collection");
    expect(item.parentElement).toHaveClass("border-t", "border-border");
    expect(item.firstElementChild).toHaveClass("collection");
    expect(screen.getByRole("link", { name: "Осень" })).toHaveClass("title");
    expect(countOf("Осень")).toHaveClass("count", "text-sm", "text-muted");
    expect(collectionToggle("Осень")).toHaveClass("toggle");
    expect(collectionToggle("Осень").querySelector("svg")).toHaveClass("arrow");
    // No line between poems.
    expect(screen.getByRole("link", { name: "А" }).closest("li")?.className).toBe("");
  });

  // implements FR-4 of collapsible-collections-and-polish
  it.each(["offline", "slow"] as const)("keeps the button usable while %s", async (status) => {
    const user = userEvent.setup();
    setConnection(status);
    renderBoard();

    await user.click(collectionToggle("Осень"));

    expect(titlesIn(collectionList("Осень"))).toEqual(["А", "Б", "В"]);
    expect(poemHandle("А")).toBeDisabled();
  });

  // implements FR-4 of collapsible-collections-and-polish
  it("ignores every collection's button while an item is held, and the arrows still move it", async () => {
    const user = userEvent.setup();
    renderBoard();
    await user.click(collectionToggle("Осень"));
    await lift(user, poemHandle("Б"));

    await user.click(collectionToggle("Осень"));
    await user.click(collectionToggle("Зима"));
    expect(expandedOf("Осень")).toBe("true");
    expect(expandedOf("Зима")).toBe("false");

    await press(user, "ArrowUp");
    expect(titlesIn(collectionList("Осень"))).toEqual(["Б", "А", "В"]);
    expect(liveRegion()).toHaveTextContent("«Б» — позиция 1 из 3.");
  });

  // implements FR-4 of collapsible-collections-and-polish
  it("keeps an open collection open, with its poems, while it is moved below a closed one", async () => {
    const user = userEvent.setup();
    vi.mocked(moveCollectionAction).mockResolvedValue({ data: { ok: true } } as never);
    const view = renderBoard();
    await user.click(collectionToggle("Осень"));

    await lift(user, collectionHandle("Осень"));
    await press(user, "ArrowDown");
    expect(titlesIn(collectionList("Осень"))).toEqual(["А", "Б", "В"]);
    await press(user, " ");
    view.refreshWith(storedAfter(BOARD, { kind: "collection", collectionId: "autumn", toIndex: 1 }));

    expect(expandedOf("Осень")).toBe("true");
    expect(titlesIn(collectionList("Осень"))).toEqual(["А", "Б", "В"]);
    expect(expandedOf("Зима")).toBe("false");
  });
});

describe("SortableWorkBoard moves into a closed collection", () => {
  const LAST_TO_WINTER: Drop = { kind: "poem", poemId: "c", from: AUTUMN, to: WINTER, toIndex: 0 };

  /** «В», the last poem of the open «Осень», one step down: the closed «Зима» takes it. */
  async function dropOnWinter(user: ReturnType<typeof userEvent.setup>) {
    await user.click(collectionToggle("Осень"));
    await lift(user, poemHandle("В"));
    await press(user, "ArrowDown");
    await press(user, " ");
  }

  // implements FR-4 of collapsible-collections-and-polish
  it("marks the collection, shows the held poem alone under its title, and passes on with the next step", async () => {
    const user = userEvent.setup();
    renderBoard();
    await user.click(collectionToggle("Осень"));
    await lift(user, poemHandle("В"));

    await press(user, "ArrowDown");
    expect(liveRegion()).toHaveTextContent("«В» помещено в сборник «Зима», позиция 1 из 2.");
    expect(collectionItem("Зима")).toHaveClass("target");
    expect(titlesIn(collectionList("Зима"))).toEqual(["В"]);
    expect(expandedOf("Зима")).toBe("false");

    await press(user, "ArrowDown");
    expect(liveRegion()).toHaveTextContent("«В» помещено в сборник «Пустой», позиция 1 из 1.");
    expect(queryCollectionList("Зима")).toBeNull();
  });

  // implements FR-4 of collapsible-collections-and-polish: the scenario of a keyboard move through a closed collection
  it("announces a step into a closed collection of two poems and the step out to the free poems", async () => {
    const user = userEvent.setup();
    renderBoard({
      collections: [
        { id: "autumn", title: "Осень", poems: [{ id: "a", title: "А" }] },
        {
          id: "winter",
          title: "Зима",
          poems: [
            { id: "b", title: "Б" },
            { id: "c", title: "В" },
          ],
        },
      ],
      freePoems: [{ id: "d", title: "Г" }],
    });
    await user.click(collectionToggle("Осень"));
    await lift(user, poemHandle("А"));

    await press(user, "ArrowDown");
    expect(liveRegion()).toHaveTextContent("«А» помещено в сборник «Зима», позиция 1 из 3.");
    await press(user, "ArrowDown");
    expect(liveRegion()).toHaveTextContent("«А» помещено в свободные, позиция 1 из 2.");
  });

  // implements FR-4 of collapsible-collections-and-polish
  it("stores the poem first, leaves the collection closed, and gives focus to its button", async () => {
    const user = userEvent.setup();
    const answer = holdNextAnswer();
    const view = renderBoard();

    await dropOnWinter(user);
    expect(movePoemAction).toHaveBeenCalledExactlyOnceWith({ poemId: "c", from: AUTUMN, to: WINTER, toIndex: 0 });
    expect(expandedOf("Зима")).toBe("false");
    expect(queryCollectionList("Зима")).toBeNull();

    view.refreshWith(storedAfter(BOARD, LAST_TO_WINTER));
    await act(async () => answer.resolve(poemAnswer({ ok: true })));
    expect(collectionToggle("Зима")).toHaveFocus();

    await user.click(collectionToggle("Зима"));
    expect(titlesIn(collectionList("Зима"))).toEqual(["В", "Г"]);
  });

  // implements FR-4 of collapsible-collections-and-polish
  it("gives focus to the button even if the author opened the collection while the move was sending", async () => {
    const user = userEvent.setup();
    const answer = holdNextAnswer();
    const view = renderBoard();
    await dropOnWinter(user);

    await user.click(collectionToggle("Зима"));
    expect(titlesIn(collectionList("Зима"))).toEqual(["В", "Г"]);
    act(() => collectionToggle("Зима").blur());
    view.refreshWith(storedAfter(BOARD, LAST_TO_WINTER));
    await act(async () => answer.resolve(poemAnswer({ ok: true })));

    expect(collectionToggle("Зима")).toHaveFocus();
  });

  // implements FR-4 of collapsible-collections-and-polish
  it("gives focus to the button of a collection closed while the move was sending, and not to the handle later", async () => {
    const user = userEvent.setup();
    const answer = holdNextAnswer();
    const view = renderBoard();
    await user.click(collectionToggle("Зима"));
    await dropOnWinter(user);

    await user.click(collectionToggle("Зима"));
    act(() => collectionToggle("Зима").blur());
    view.refreshWith(storedAfter(BOARD, LAST_TO_WINTER));
    await act(async () => answer.resolve(poemAnswer({ ok: true })));
    expect(collectionToggle("Зима")).toHaveFocus();

    await user.click(collectionToggle("Зима"));
    expect(poemHandle("В")).toBeInTheDocument();
    expect(collectionToggle("Зима")).toHaveFocus();
  });

  // implements FR-4 of collapsible-collections-and-polish
  it("gives the first poem of a never opened empty collection a closed row with a button, and focus to it", async () => {
    const user = userEvent.setup();
    const answer = holdNextAnswer();
    const view = renderBoard();
    await user.click(collectionToggle("Зима"));
    await lift(user, poemHandle("Г"));
    await press(user, "ArrowDown");
    await press(user, " ");

    view.refreshWith(storedAfter(BOARD, { kind: "poem", poemId: "d", from: WINTER, to: EMPTY, toIndex: 0 }));
    await act(async () => answer.resolve(poemAnswer({ ok: true })));

    expect(countOf("Пустой")).toHaveTextContent("1 произведение");
    expect(expandedOf("Пустой")).toBe("false");
    expect(collectionToggle("Пустой")).toHaveFocus();
    expect(countOf("Зима")).toHaveTextContent("0 произведений");
    expect(queryCollectionToggle("Зима")).not.toBeInTheDocument();
  });

  // implements FR-4 of collapsible-collections-and-polish
  it("lists the next poem of an opened collection that was emptied, as an open one, with focus on its handle", async () => {
    const user = userEvent.setup();
    const filled: Arrangement = {
      collections: [{ id: "autumn", title: "Осень", poems: [{ id: "a", title: "А" }] }],
      freePoems: [{ id: "b", title: "Б" }],
    };
    const emptying: Drop = { kind: "poem", poemId: "a", from: AUTUMN, to: FREE, toIndex: 0 };
    const filling: Drop = { kind: "poem", poemId: "b", from: FREE, to: AUTUMN, toIndex: 0 };
    const view = renderBoard(filled);
    await user.click(collectionToggle("Осень"));

    const firstAnswer = holdNextAnswer();
    await lift(user, poemHandle("А"));
    await press(user, "ArrowDown");
    await press(user, " ");
    view.refreshWith(storedAfter(filled, emptying));
    await act(async () => firstAnswer.resolve(poemAnswer({ ok: true })));
    expect(queryCollectionToggle("Осень")).not.toBeInTheDocument();

    const secondAnswer = holdNextAnswer();
    await lift(user, poemHandle("Б"));
    await press(user, "ArrowUp", 2);
    await press(user, " ");
    view.refreshWith(storedAfter(filled, emptying, filling));
    await act(async () => secondAnswer.resolve(poemAnswer({ ok: true })));

    expect(expandedOf("Осень")).toBe("true");
    expect(titlesIn(collectionList("Осень"))).toEqual(["Б"]);
    expect(poemHandle("Б")).toHaveFocus();
  });

  // implements FR-4 of collapsible-collections-and-polish
  it("returns the poem and the old count after a refused drop, the collection closed and the alert focused", async () => {
    const user = userEvent.setup();
    const answer = holdNextAnswer();
    renderBoard();

    await dropOnWinter(user);
    expect(countOf("Зима")).toHaveTextContent("2 произведения");
    await act(async () => answer.resolve(poemAnswer({ ok: false, reason: "failed" })));

    expect(titlesIn(collectionList("Осень"))).toEqual(["А", "Б", "В"]);
    expect(countOf("Зима")).toHaveTextContent("1 произведение");
    expect(expandedOf("Зима")).toBe("false");
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(FAILED_TEXT);
    expect(alert.parentElement).toHaveFocus();
  });
});

describe("SortableWorkBoard counts", () => {
  /** A collection of `count` poems. */
  function collectionOf(id: string, title: string, count: number) {
    const poems = Array.from({ length: count }, (_, index) => ({ id: `${id}-${index}`, title: `${title} ${index}` }));
    return { id, title, poems };
  }

  const total = () => screen.queryByText(/^Всего произведений/);

  // implements FR-3 of collapsible-collections-and-polish
  it("words each collection's count, and counts all the author's poems above the lists", () => {
    renderBoard({
      collections: [collectionOf("x", "Письма", 1), collectionOf("y", "Весна", 3), collectionOf("z", "Зимние тетради", 5)],
      freePoems: collectionOf("free", "Свободное", 3).poems,
    });

    expect(countOf("Письма")).toHaveTextContent("1 произведение");
    expect(countOf("Весна")).toHaveTextContent("3 произведения");
    expect(countOf("Зимние тетради")).toHaveTextContent("5 произведений");
    expect(total()).toHaveTextContent("Всего произведений: 12");
    const heading = screen.getByRole("heading", { level: 2 });
    const position = total()?.compareDocumentPosition(heading) ?? 0;
    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  // implements FR-3 of collapsible-collections-and-polish
  it("changes two counts while a poem is held and after the drop, and never the total", async () => {
    const user = userEvent.setup();
    const answer = holdNextAnswer();
    renderBoard();
    await user.click(collectionToggle("Осень"));
    await lift(user, poemHandle("В"));
    expect(countOf("Осень")).toHaveTextContent("3 произведения");

    await press(user, "ArrowDown");
    expect(countOf("Осень")).toHaveTextContent("2 произведения");
    expect(countOf("Зима")).toHaveTextContent("2 произведения");
    expect(total()).toHaveTextContent("Всего произведений: 6");

    await press(user, " ");
    expect(countOf("Осень")).toHaveTextContent("2 произведения");
    expect(countOf("Зима")).toHaveTextContent("2 произведения");
    expect(total()).toHaveTextContent("Всего произведений: 6");
    await act(async () => answer.resolve(poemAnswer({ ok: true })));
  });

  // implements FR-3 of collapsible-collections-and-polish
  it("shows no total for an author with empty collections only", () => {
    renderBoard({ collections: [collectionOf("x", "Письма", 0)], freePoems: [] });

    expect(countOf("Письма")).toHaveTextContent("0 произведений");
    expect(total()).not.toBeInTheDocument();
  });
});

describe("SortableWorkBoard on a page the app keeps", () => {
  const MOVED_UP: Drop = { kind: "poem", poemId: "c", from: AUTUMN, to: AUTUMN, toIndex: 1 };

  /** The board on a page that is left and returned to: Next hides it in an `Activity` and keeps its state. */
  function renderKeptBoard() {
    const page = (isShown: boolean, { collections, freePoems }: Arrangement) => (
      <>
        <button>elsewhere</button>
        <Activity mode={isShown ? "visible" : "hidden"}>
          <SortableWorkBoard collections={collections} freePoems={freePoems} />
        </Activity>
      </>
    );
    const view = render(page(true, BOARD));
    return {
      leave: (arrangement = BOARD) => {
        view.rerender(page(false, arrangement));
        act(() => screen.getByRole("button", { name: "elsewhere" }).focus());
      },
      comeBack: (arrangement = BOARD) => view.rerender(page(true, arrangement)),
    };
  }

  async function moveLastPoemUp(user: ReturnType<typeof userEvent.setup>) {
    await user.click(collectionToggle("Осень"));
    await lift(user, poemHandle("В"));
    await press(user, "ArrowUp");
    await press(user, " ");
  }

  const elsewhere = () => screen.getByRole("button", { name: "elsewhere" });

  // implements FR-4 of collapsible-collections-and-polish
  it("keeps its open collections and leaves focus alone after a stored move", async () => {
    const user = userEvent.setup();
    vi.mocked(movePoemAction).mockResolvedValue(poemAnswer({ ok: true }));
    const moved = storedAfter(BOARD, MOVED_UP);
    const page = renderKeptBoard();
    await moveLastPoemUp(user);
    await waitFor(() => expect(poemHandle("В")).toHaveFocus());

    page.leave(moved);
    page.comeBack(moved);

    expect(titlesIn(collectionList("Осень"))).toEqual(["А", "В", "Б"]);
    expect(expandedOf("Зима")).toBe("false");
    expect(elsewhere()).toHaveFocus();
  });

  // implements FR-4 of collapsible-collections-and-polish
  it("leaves focus alone when it comes back with an alert, which stays", async () => {
    const user = userEvent.setup();
    vi.mocked(movePoemAction).mockResolvedValue(poemAnswer({ ok: false, reason: "failed" }));
    const page = renderKeptBoard();
    await moveLastPoemUp(user);
    await waitFor(() => expect(screen.getByRole("alert").parentElement).toHaveFocus());

    page.leave();
    page.comeBack();

    expect(screen.getByRole("alert")).toHaveTextContent(FAILED_TEXT);
    expect(elsewhere()).toHaveFocus();
  });

  // implements FR-4 of collapsible-collections-and-polish
  it.each([
    ["a stored move", { ok: true }],
    ["a refused move", { ok: false, reason: "failed" }],
  ] as const)("leaves focus alone when the answer came while the page was hidden: %s", async (_case, result) => {
    const user = userEvent.setup();
    const answer = holdNextAnswer();
    const page = renderKeptBoard();
    await moveLastPoemUp(user);

    page.leave();
    await act(async () => answer.resolve(poemAnswer(result)));
    page.comeBack();

    expect(elsewhere()).toHaveFocus();
  });
});
