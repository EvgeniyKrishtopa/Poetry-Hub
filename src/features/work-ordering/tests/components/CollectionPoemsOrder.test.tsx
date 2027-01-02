import { act, render, screen } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { type ConnectionStatus, useConnectionStatus } from "@/shared/lib/network/use-connection-status";
import { useSessionExpiredNotice } from "@/shared/lib/one-time-notice/session-expired-notice.store";

import { movePoemAction } from "../../actions/move-poem.actions";
import { CollectionPoemsOrder } from "../../components/CollectionPoemsOrder/CollectionPoemsOrder";
import type { BoardCollection, BoardPoem } from "../../model/work-ordering.types";

import {
  deferred,
  letGo,
  lift,
  liveRegion,
  poemAnswer,
  poemHandle,
  type PoemResponse,
  press,
  titlesIn,
} from "./work-board-helpers";

const { replace, refresh } = vi.hoisted(() => ({ replace: vi.fn(), refresh: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ replace, refresh }) }));
vi.mock("../../actions/move-poem.actions", () => ({ movePoemAction: vi.fn() }));
vi.mock("../../actions/move-collection.actions", () => ({ moveCollectionAction: vi.fn() }));
vi.mock("@/shared/lib/network/use-connection-status", () => ({ useConnectionStatus: vi.fn() }));

const FAILED_TEXT = "Не удалось сохранить порядок. Попробуйте ещё раз.";
const RATE_LIMITED_TEXT = "Слишком много перестановок за минуту. Подождите немного и повторите.";
const RESTRICTED_TEXT = "Ваш аккаунт заблокирован: изменения недоступны.";
const STALE_TEXT = "Список изменился в другой вкладке. Мы обновили его — попробуйте ещё раз.";

const AUTUMN = { kind: "collection", collectionId: "autumn" } as const;
const A: BoardPoem = { id: "a", title: "А" };
const B: BoardPoem = { id: "b", title: "Б" };
const C: BoardPoem = { id: "c", title: "В" };

function autumnWith(...poems: readonly BoardPoem[]): BoardCollection {
  return { id: AUTUMN.collectionId, title: "Осень", poems };
}

function setConnection(status: ConnectionStatus) {
  vi.mocked(useConnectionStatus).mockReturnValue(status);
}

function renderOrder(...poems: readonly BoardPoem[]) {
  const view = render(<CollectionPoemsOrder collection={autumnWith(...poems)} />);

  /** What the page's refresh does after an answer: the same list with the stored poems of now. */
  function refreshWith(...stored: readonly BoardPoem[]) {
    view.rerender(<CollectionPoemsOrder collection={autumnWith(...stored)} />);
  }

  return { ...view, refreshWith };
}

/** Holds the next move's answer back until the test sends it. */
function holdNextAnswer() {
  const answer = deferred<PoemResponse>();
  vi.mocked(movePoemAction).mockReturnValueOnce(answer.promise);
  return answer;
}

async function dropLastPoemFirst(user: UserEvent) {
  await lift(user, poemHandle("В"));
  await press(user, "ArrowUp", 2);
  await press(user, " ");
}

const shownTitles = () => titlesIn(screen.getByRole("list"));

beforeEach(() => {
  setConnection("online");
});

afterEach(() => {
  letGo();
  vi.clearAllMocks();
  useSessionExpiredNotice.getState().clearSessionExpired();
});

describe("CollectionPoemsOrder", () => {
  // implements FR-6 of collapsible-collections-and-polish
  it("lists the poems as links, each after its handle, with no collection row and no button", () => {
    renderOrder(A, B, C);

    expect(shownTitles()).toEqual(["А", "Б", "В"]);
    const link = screen.getByRole("link", { name: "А" });
    expect(link).toHaveAttribute("href", "/account/poems/a");
    expect(link.previousElementSibling).toBe(poemHandle("А"));
    expect(screen.getAllByRole("button")).toEqual([poemHandle("А"), poemHandle("Б"), poemHandle("В")]);
  });

  // implements FR-6 of collapsible-collections-and-polish: the page's list as it was, without the board's indent
  it("keeps the flat look: the list's own class and the larger titles", () => {
    renderOrder(A);

    expect(screen.getByRole("list")).toHaveClass("flat", { exact: true });
    expect(screen.getByRole("link", { name: "А" })).toHaveClass("text-lg", "font-display");
  });

  // implements FR-6 of collapsible-collections-and-polish
  it("shows the new order at once, stores it inside the same collection, and returns focus to the handle", async () => {
    const user = userEvent.setup();
    const answer = holdNextAnswer();
    const view = renderOrder(A, B, C);

    await dropLastPoemFirst(user);
    expect(shownTitles()).toEqual(["В", "А", "Б"]);
    expect(movePoemAction).toHaveBeenCalledExactlyOnceWith({ poemId: "c", from: AUTUMN, to: AUTUMN, toIndex: 0 });
    expect(poemHandle("А")).toBeDisabled();

    view.refreshWith(C, A, B);
    await act(async () => answer.resolve(poemAnswer({ ok: true })));
    expect(shownTitles()).toEqual(["В", "А", "Б"]);
    expect(poemHandle("В")).toHaveFocus();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  // implements FR-6 of collapsible-collections-and-polish
  it("announces a keyboard move with the place in the list", async () => {
    const user = userEvent.setup();
    renderOrder(A, B, C);

    await lift(user, poemHandle("В"));
    await press(user, "ArrowUp");

    expect(liveRegion()).toHaveTextContent("«В» — позиция 2 из 3.");
    expect(shownTitles()).toEqual(["А", "В", "Б"]);
  });

  // implements FR-6 of collapsible-collections-and-polish: a poem never leaves the collection here
  it.each([
    ["last", "В", "ArrowDown"],
    ["first", "А", "ArrowUp"],
  ])("does nothing, silently, at the %s place", async (_place, title, key) => {
    const user = userEvent.setup();
    renderOrder(A, B, C);

    await lift(user, poemHandle(title));
    await press(user, key);
    expect(liveRegion()).toHaveTextContent(`Взято: «${title}».`);
    expect(shownTitles()).toEqual(["А", "Б", "В"]);

    await press(user, " ");
    expect(movePoemAction).not.toHaveBeenCalled();
  });

  // implements FR-6 of collapsible-collections-and-polish
  it.each([
    ["failed", FAILED_TEXT],
    ["rate-limited", RATE_LIMITED_TEXT],
    ["restricted", RESTRICTED_TEXT],
  ] as const)("returns the old order after a %s move, with focus on the alert above the list", async (reason, text) => {
    const user = userEvent.setup();
    const answer = holdNextAnswer();
    renderOrder(A, B, C);

    await dropLastPoemFirst(user);
    await act(async () => answer.resolve(poemAnswer({ ok: false, reason })));

    expect(shownTitles()).toEqual(["А", "Б", "В"]);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(text);
    expect(alert.parentElement).toHaveFocus();
    const position = alert.compareDocumentPosition(screen.getByRole("list"));
    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  // implements FR-6 of collapsible-collections-and-polish
  it("sends an expired session to /login with the session-expired marker, and shows no alert", async () => {
    const user = userEvent.setup();
    const answer = holdNextAnswer();
    renderOrder(A, B, C);

    await dropLastPoemFirst(user);
    await act(async () => answer.resolve(poemAnswer({ ok: false, reason: "unauthenticated" })));

    expect(replace).toHaveBeenCalledExactlyOnceWith("/login");
    expect(refresh).toHaveBeenCalledOnce();
    expect(useSessionExpiredNotice.getState().expired).toBe(true);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  // implements FR-6 of collapsible-collections-and-polish
  it("shows the stored list and focuses the alert when the poem left in another tab", async () => {
    const user = userEvent.setup();
    const answer = holdNextAnswer();
    const view = renderOrder(A, B, C);

    await dropLastPoemFirst(user);
    view.refreshWith(A, B);
    await act(async () => answer.resolve(poemAnswer({ ok: false, reason: "stale" })));

    expect(shownTitles()).toEqual(["А", "Б"]);
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(STALE_TEXT);
    expect(alert.parentElement).toHaveFocus();
  });

  // implements FR-6 of collapsible-collections-and-polish
  it("shows the alert alone, with focus, when every poem left in another tab", async () => {
    const user = userEvent.setup();
    const answer = holdNextAnswer();
    const view = renderOrder(A, B, C);

    await dropLastPoemFirst(user);
    view.refreshWith();
    await act(async () => answer.resolve(poemAnswer({ ok: false, reason: "stale" })));

    expect(screen.queryByRole("list")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent(STALE_TEXT);
    expect(alert.parentElement).toHaveFocus();
  });

  // implements FR-6 of collapsible-collections-and-polish
  it("renders no element for a collection without poems, its live region included", () => {
    const { container } = renderOrder();

    expect(container).toBeEmptyDOMElement();
  });

  // implements FR-6 of collapsible-collections-and-polish
  it.each(["offline", "slow"] as const)("disables every handle while %s and adds no notice of its own", (status) => {
    setConnection(status);
    renderOrder(A, B);

    expect(poemHandle("А")).toBeDisabled();
    expect(poemHandle("Б")).toBeDisabled();
    // The only statuses are the two live regions, the list's and the library's, and both are silent.
    const statuses = screen.getAllByRole("status").map((status) => status.textContent);
    expect(statuses).toEqual(["", ""]);
  });

  // implements FR-6 of collapsible-collections-and-polish: Next keeps a left page in the document
  it("describes its handles by its own instructions while another list is in the document", () => {
    render(
      <>
        <CollectionPoemsOrder collection={autumnWith(A)} />
        <CollectionPoemsOrder collection={{ id: "winter", title: "Зима", poems: [B] }} />
      </>,
    );

    const first = poemHandle("А").getAttribute("aria-describedby");
    const second = poemHandle("Б").getAttribute("aria-describedby");
    expect(first).not.toBe(second);
    for (const id of [first, second]) {
      const instructions = document.querySelectorAll(`[id="${id}"]`);
      expect(instructions).toHaveLength(1);
      expect(instructions[0]).toHaveTextContent("Нажмите пробел, чтобы взять.");
    }
  });
});
