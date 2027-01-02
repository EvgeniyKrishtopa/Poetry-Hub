import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CONNECTION_NOTICE_MESSAGES } from "@/shared/ui/ui-messages";

import { addHomeAuthorAction } from "../../actions/add-home-author.actions";
import { addHomePoemAction } from "../../actions/add-home-poem.actions";
import { AddToHomeButton } from "../../components/AddToHomeButton/AddToHomeButton";
import { ADD_TO_HOME_COPY } from "../../model/admin-messages";
import type { HomeAddResult, HomeEntryKind } from "../../model/home-entry.types";

vi.mock("../../actions/add-home-poem.actions", () => ({ addHomePoemAction: vi.fn() }));
vi.mock("../../actions/add-home-author.actions", () => ({ addHomeAuthorAction: vi.fn() }));
vi.mock("../../actions/replace-home-entry.actions", () => ({ replaceHomeEntryAction: vi.fn() }));
const connection = vi.hoisted(() => ({ status: "online" as "online" | "offline" }));
vi.mock("@/shared/lib/network/use-connection", () => ({
  useConnection: () => ({ status: connection.status, isOnline: connection.status === "online" }),
}));

afterEach(() => {
  vi.clearAllMocks();
  connection.status = "online";
});

const ENTRY_ID = "30000000-0000-4000-8000-000000000051";

type Answer = HomeAddResult;
type PoemResponse = Awaited<ReturnType<typeof addHomePoemAction>>;
type AuthorResponse = Awaited<ReturnType<typeof addHomeAuthorAction>>;

/** Both actions answer the same: a test presses the button of one kind only. */
function answerWith(answer: Answer) {
  vi.mocked(addHomePoemAction).mockResolvedValue({ data: answer } as PoemResponse);
  vi.mocked(addHomeAuthorAction).mockResolvedValue({ data: answer } as AuthorResponse);
}

/** Leaves the next poem call unanswered until the returned function is called. */
function holdAnswer(): (answer: Answer) => Promise<void> {
  const { promise, resolve } = Promise.withResolvers<PoemResponse>();
  vi.mocked(addHomePoemAction).mockReturnValueOnce(promise);
  return (answer) => act(async () => resolve({ data: answer } as PoemResponse));
}

const button = () => screen.queryByRole("button", { name: ADD_TO_HOME_COPY.button });
const elsewhere = () => screen.getByRole("button", { name: "elsewhere" });

async function press() {
  await userEvent.click(screen.getByRole("button", { name: ADD_TO_HOME_COPY.button }));
}

function expectFocusOnMessage(text: string) {
  expect(screen.getByText(text).parentElement).toHaveFocus();
}

/** The control, and a way to hand it what the server's refresh says about the entry. */
function renderControl(kind: HomeEntryKind, isChosen = false) {
  const view = render(<AddToHomeButton kind={kind} id={ENTRY_ID} isChosen={isChosen} />);
  return {
    container: view.container,
    refresh: (nextIsChosen: boolean) =>
      view.rerender(<AddToHomeButton kind={kind} id={ENTRY_ID} isChosen={nextIsChosen} />),
  };
}

/** The control on a page that is left and returned to: Next hides it in an `Activity` and keeps its state. */
function renderOnKeptPage() {
  const page = (isShown: boolean, isChosen: boolean) => (
    <>
      <button>elsewhere</button>
      <Activity mode={isShown ? "visible" : "hidden"}>
        <AddToHomeButton kind="poem" id={ENTRY_ID} isChosen={isChosen} />
      </Activity>
    </>
  );
  const view = render(page(true, false));
  return {
    refresh: (isChosen: boolean) => view.rerender(page(true, isChosen)),
    leave: (isChosen: boolean) => {
      view.rerender(page(false, isChosen));
      act(() => elsewhere().focus());
    },
    comeBack: (isChosen: boolean) => view.rerender(page(true, isChosen)),
  };
}

describe("AddToHomeButton for a chosen entry", () => {
  // implements FR-7 of collapsible-collections-and-polish
  it.each([
    ["poem", "added", ADD_TO_HOME_COPY.added],
    ["author", "added", ADD_TO_HOME_COPY.added],
    ["poem", "already-in-list", ADD_TO_HOME_COPY.alreadyInList],
    ["author", "already-in-list", ADD_TO_HOME_COPY.alreadyInList],
  ] as const)("on a %s page that answered %s keeps the message with focus and drops the button", async (kind, status, text) => {
    answerWith({ ok: true, status });
    const control = renderControl(kind);

    await press();
    expectFocusOnMessage(text);
    control.refresh(true);

    expect(button()).not.toBeInTheDocument();
    expectFocusOnMessage(text);
  });

  // implements FR-7 of collapsible-collections-and-polish
  it("shows the message with focus when the refreshed page comes before the answer", async () => {
    const answer = holdAnswer();
    const control = renderControl("poem");
    await press();

    control.refresh(true);
    expect(control.container).toBeEmptyDOMElement();
    await answer({ ok: true, status: "added" });

    expectFocusOnMessage(ADD_TO_HOME_COPY.added);
    expect(button()).not.toBeInTheDocument();
  });

  // implements FR-7 of collapsible-collections-and-polish
  it("renders nothing, not even an empty box, without a message", () => {
    const { container } = renderControl("poem", true);

    expect(container).toBeEmptyDOMElement();
  });

  // implements FR-7 of collapsible-collections-and-polish
  it("shows no connection notice where there is no button to disable", async () => {
    answerWith({ ok: true, status: "added" });
    const control = renderControl("poem");
    await press();

    connection.status = "offline";
    control.refresh(true);

    expect(screen.getByText(ADD_TO_HOME_COPY.added)).toBeInTheDocument();
    expect(screen.queryByText(CONNECTION_NOTICE_MESSAGES.offline)).not.toBeInTheDocument();
  });

  // implements FR-7 of collapsible-collections-and-polish
  it.each([
    [
      "a full list that can't be read",
      { ok: true, status: "limit-reached", entries: null },
      ADD_TO_HOME_COPY.limitReached.poem,
    ],
    ["a poem that is gone", { ok: true, status: "not-found" }, ADD_TO_HOME_COPY.notFound.poem],
    ["a failed call", { ok: false, reason: "unavailable" }, ADD_TO_HOME_COPY.failed],
  ] as const)("keeps the button after %s, with focus on the message", async (_case, answer, text) => {
    answerWith(answer);
    renderControl("poem");

    await press();

    expect(button()).toBeEnabled();
    expectFocusOnMessage(text);
  });
});

describe("AddToHomeButton on a page the app keeps", () => {
  // implements FR-7 of collapsible-collections-and-polish
  it("has the button back and no old message after the entry was removed from the home page", async () => {
    answerWith({ ok: true, status: "added" });
    const page = renderOnKeptPage();
    await press();
    page.refresh(true);

    page.leave(true);
    page.comeBack(false);

    expect(button()).toBeEnabled();
    expect(screen.queryByText(ADD_TO_HOME_COPY.added)).not.toBeInTheDocument();
    expect(elsewhere()).toHaveFocus();
  });

  // implements FR-7 of collapsible-collections-and-polish
  it("renders nothing for an entry that is still chosen, and leaves focus alone", async () => {
    answerWith({ ok: true, status: "added" });
    const page = renderOnKeptPage();
    await press();
    page.refresh(true);

    page.leave(true);
    page.comeBack(true);

    expect(button()).not.toBeInTheDocument();
    expect(screen.queryByText(ADD_TO_HOME_COPY.added)).not.toBeInTheDocument();
    expect(elsewhere()).toHaveFocus();
  });

  // implements FR-7 of collapsible-collections-and-polish
  it("shows no message for an answer that came while the page was hidden, and the button works", async () => {
    const answer = holdAnswer();
    const page = renderOnKeptPage();
    await press();

    page.leave(false);
    await answer({ ok: true, status: "limit-reached", entries: null });
    page.comeBack(false);

    expect(screen.queryByText(ADD_TO_HOME_COPY.limitReached.poem)).not.toBeInTheDocument();
    expect(elsewhere()).toHaveFocus();
    expect(button()).toBeEnabled();

    answerWith({ ok: true, status: "added" });
    await press();

    expect(addHomePoemAction).toHaveBeenCalledTimes(2);
    expectFocusOnMessage(ADD_TO_HOME_COPY.added);
  });

  // implements FR-7 of collapsible-collections-and-polish
  it("shows no message for an answer that came after the return, and the button works again", async () => {
    const answer = holdAnswer();
    const page = renderOnKeptPage();
    await press();

    page.leave(false);
    page.comeBack(false);
    expect(button()).toBeDisabled();
    await answer({ ok: false, reason: "unavailable" });

    expect(screen.queryByText(ADD_TO_HOME_COPY.failed)).not.toBeInTheDocument();
    expect(elsewhere()).toHaveFocus();
    expect(button()).toBeEnabled();

    answerWith({ ok: true, status: "added" });
    await press();

    expectFocusOnMessage(ADD_TO_HOME_COPY.added);
  });
});
