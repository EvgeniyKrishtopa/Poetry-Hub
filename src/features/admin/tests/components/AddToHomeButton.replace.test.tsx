import { act, createEvent, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Activity } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { stubModalDialog } from "@/shared/ui/tests/stub-modal-dialog";

import { addHomeAuthorAction } from "../../actions/add-home-author.actions";
import { addHomePoemAction } from "../../actions/add-home-poem.actions";
import { replaceHomeEntryAction } from "../../actions/replace-home-entry.actions";
import { AddToHomeButton } from "../../components/AddToHomeButton/AddToHomeButton";
import { ADD_TO_HOME_COPY, ADMIN_HOME_PAGE_COPY, REPLACE_HOME_ENTRY_COPY } from "../../model/admin-messages";
import type {
  HomeActionResult,
  HomeAddResult,
  HomeEntryKind,
  HomeReplaceStatus,
} from "../../model/home-entry.types";
import { chosenAuthors, chosenPoems } from "../support/home-entries";

vi.mock("../../actions/add-home-poem.actions", () => ({ addHomePoemAction: vi.fn() }));
vi.mock("../../actions/add-home-author.actions", () => ({ addHomeAuthorAction: vi.fn() }));
vi.mock("../../actions/replace-home-entry.actions", () => ({ replaceHomeEntryAction: vi.fn() }));
const connection = vi.hoisted(() => ({ status: "online" as "online" | "slow" | "offline" }));
vi.mock("@/shared/lib/network/use-connection", () => ({
  useConnection: () => ({ status: connection.status, isOnline: connection.status === "online" }),
}));

stubModalDialog();

// A browser sends `close` in a task of its own, after the code that closed the dialog has run. The shared stub sends it
// at once, which would hide a button that takes focus back from the message, so here it waits for `settleClose`.
const closedDialogs: HTMLDialogElement[] = [];
beforeEach(() => {
  closedDialogs.length = 0;
  vi.spyOn(HTMLDialogElement.prototype, "close").mockImplementation(function close(this: HTMLDialogElement) {
    if (!this.open) return;
    this.open = false;
    closedDialogs.push(this);
  });
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
  connection.status = "online";
});

const NEW_ID = "30000000-0000-4000-8000-000000000051";
const PICKED_POEM = chosenPoems[1];

type ReplaceResult = HomeActionResult<HomeReplaceStatus>;
type PoemResponse = Awaited<ReturnType<typeof addHomePoemAction>>;
type AuthorResponse = Awaited<ReturnType<typeof addHomeAuthorAction>>;
type ReplaceResponse = Awaited<ReturnType<typeof replaceHomeEntryAction>>;

function answerAddWith(poemAnswer: HomeAddResult, authorAnswer: HomeAddResult = poemAnswer) {
  vi.mocked(addHomePoemAction).mockResolvedValue({ data: poemAnswer } as PoemResponse);
  vi.mocked(addHomeAuthorAction).mockResolvedValue({ data: authorAnswer } as AuthorResponse);
}

function answerFullLists() {
  answerAddWith(
    { ok: true, status: "limit-reached", entries: chosenPoems },
    { ok: true, status: "limit-reached", entries: chosenAuthors },
  );
}

function answerReplaceWith(answer: ReplaceResult) {
  vi.mocked(replaceHomeEntryAction).mockResolvedValue({ data: answer } as ReplaceResponse);
}

/** Leaves the next add unanswered until the returned function is called. */
function holdAdd(): (answer: HomeAddResult) => Promise<void> {
  const { promise, resolve } = Promise.withResolvers<PoemResponse>();
  vi.mocked(addHomePoemAction).mockReturnValueOnce(promise);
  return (answer) => act(async () => resolve({ data: answer } as PoemResponse));
}

/** Leaves the next replacement unanswered until the returned function is called. */
function holdReplace(): (answer: ReplaceResult) => Promise<void> {
  const { promise, resolve } = Promise.withResolvers<ReplaceResponse>();
  vi.mocked(replaceHomeEntryAction).mockReturnValueOnce(promise);
  return (answer) => act(async () => resolve({ data: answer } as ReplaceResponse));
}

/** Sends the waiting `close` events, then runs the task in which the dialog decides whether to stand open again. */
async function settleClose() {
  await act(async () => {
    for (const closedDialog of closedDialogs.splice(0)) closedDialog.dispatchEvent(new Event("close"));
    await new Promise((resolve) => setTimeout(resolve));
  });
}

const button = () => screen.queryByRole("button", { name: ADD_TO_HOME_COPY.button });
const dialog = () => screen.queryByRole("dialog");
const elsewhere = () => screen.getByRole("button", { name: "elsewhere" });

async function press() {
  await userEvent.click(screen.getByRole("button", { name: ADD_TO_HOME_COPY.button }));
}

async function pick(label: string) {
  await userEvent.click(screen.getByRole("radio", { name: label }));
}

async function confirm() {
  await userEvent.click(screen.getByRole("button", { name: REPLACE_HOME_ENTRY_COPY.confirm }));
  await settleClose();
}

async function cancelWithButton(name: string = REPLACE_HOME_ENTRY_COPY.cancel) {
  await userEvent.click(screen.getByRole("button", { name }));
}

function expectFocusOnMessage(text: string) {
  expect(screen.getByText(text).parentElement).toHaveFocus();
}

/** The control, and a way to render it again with what the server's refresh says about the entry. */
function renderControl(kind: HomeEntryKind = "poem") {
  const view = render(<AddToHomeButton kind={kind} id={NEW_ID} isChosen={false} />);
  return {
    container: view.container,
    refresh: (isChosen: boolean) => view.rerender(<AddToHomeButton kind={kind} id={NEW_ID} isChosen={isChosen} />),
  };
}

/** The control on a page that is left and returned to: Next hides it in an `Activity` and keeps its state. */
function renderOnKeptPage() {
  const page = (isShown: boolean, isChosen: boolean) => (
    <>
      <button>elsewhere</button>
      <Activity mode={isShown ? "visible" : "hidden"}>
        <AddToHomeButton kind="poem" id={NEW_ID} isChosen={isChosen} />
      </Activity>
    </>
  );
  const view = render(page(true, false));
  return {
    leave: async () => {
      view.rerender(page(false, false));
      act(() => elsewhere().focus());
      await settleClose();
    },
    comeBack: (isChosen: boolean) => view.rerender(page(true, isChosen)),
    refresh: (isChosen: boolean) => view.rerender(page(true, isChosen)),
  };
}

/** Every dialog element in the document, one on a hidden page included. */
function expectNoOpenDialog() {
  for (const element of document.querySelectorAll("dialog")) expect(element).not.toHaveAttribute("open");
}

describe("AddToHomeButton with a full list", () => {
  // implements FR-8 of collapsible-collections-and-polish
  it("adds the fourth entry with no dialog", async () => {
    answerAddWith({ ok: true, status: "added" });
    renderControl();

    await press();

    expect(dialog()).not.toBeInTheDocument();
    expectFocusOnMessage(ADD_TO_HOME_COPY.added);
  });

  // implements FR-8 of collapsible-collections-and-polish
  it.each([
    ["poem", chosenPoems],
    ["author", chosenAuthors],
  ] as const)("offers the chosen entries on a %s page, and writes nothing yet", async (kind, entries) => {
    answerFullLists();
    renderControl(kind);

    await press();

    expect(dialog()).toHaveAccessibleName(REPLACE_HOME_ENTRY_COPY.title[kind]);
    expect(screen.getAllByRole("radio").map((option) => option.getAttribute("value"))).toEqual(
      entries.map((entry) => entry.id),
    );
    for (const option of screen.getAllByRole("radio")) expect(option).not.toBeChecked();
    expect(screen.queryByText(ADD_TO_HOME_COPY.limitReached[kind])).not.toBeInTheDocument();
    expect(replaceHomeEntryAction).not.toHaveBeenCalled();
  });

  // implements FR-8 of collapsible-collections-and-polish
  it.each([
    ["poem", chosenPoems[1]],
    ["author", chosenAuthors[2]],
  ] as const)("replaces the picked %s: the dialog closes, the message has focus, the button goes", async (kind, picked) => {
    answerFullLists();
    answerReplaceWith({ ok: true, status: "replaced" });
    const control = renderControl(kind);
    await press();

    await pick(picked.label);
    await confirm();

    expect(replaceHomeEntryAction).toHaveBeenCalledExactlyOnceWith({ kind, id: NEW_ID, replacedId: picked.id });
    expect(dialog()).not.toBeInTheDocument();
    expectFocusOnMessage(ADD_TO_HOME_COPY.added);

    control.refresh(true);
    expect(button()).not.toBeInTheDocument();
    expectFocusOnMessage(ADD_TO_HOME_COPY.added);
  });

  // implements FR-8 of collapsible-collections-and-polish
  it("shows the message with focus when the refreshed page comes before the answer", async () => {
    answerFullLists();
    const answer = holdReplace();
    const control = renderControl();
    await press();
    await pick(PICKED_POEM.label);
    await confirm();

    control.refresh(true);
    expect(control.container).toBeEmptyDOMElement();
    await answer({ ok: true, status: "replaced" });
    await settleClose();

    expectFocusOnMessage(ADD_TO_HOME_COPY.added);
    expect(button()).not.toBeInTheDocument();
  });

  // implements FR-8 of collapsible-collections-and-polish
  it("says it is already shown when the new poem was chosen meanwhile, and the button goes", async () => {
    answerFullLists();
    answerReplaceWith({ ok: true, status: "already-in-list" });
    const control = renderControl();
    await press();
    await pick(PICKED_POEM.label);

    await confirm();
    control.refresh(true);

    expect(dialog()).not.toBeInTheDocument();
    expect(button()).not.toBeInTheDocument();
    expectFocusOnMessage(ADD_TO_HOME_COPY.alreadyInList);
  });

  // implements FR-8 of collapsible-collections-and-polish
  it.each([
    ["stale", ADMIN_HOME_PAGE_COPY.stale],
    ["not-found", ADD_TO_HOME_COPY.notFound.poem],
  ] as const)("closes the dialog on %s, with focus on the message and the button kept", async (status, text) => {
    answerFullLists();
    answerReplaceWith({ ok: true, status });
    renderControl();
    await press();
    await pick(PICKED_POEM.label);

    await confirm();

    expect(dialog()).not.toBeInTheDocument();
    expect(button()).toBeEnabled();
    expectFocusOnMessage(text);
  });

  // implements FR-8 of collapsible-collections-and-polish
  it.each([
    ["unavailable", ADD_TO_HOME_COPY.failed],
    ["unauthenticated", ADD_TO_HOME_COPY.unauthenticated],
    ["forbidden", ADD_TO_HOME_COPY.forbidden],
  ] as const)("keeps the dialog and the pick when the call ends as %s, and a second try works", async (reason, text) => {
    answerFullLists();
    answerReplaceWith({ ok: false, reason });
    renderControl();
    await press();
    await pick(PICKED_POEM.label);

    await confirm();

    const openDialog = screen.getByRole("dialog");
    expect(within(openDialog).getByText(text)).toBeInTheDocument();
    expect(screen.getAllByText(text)).toHaveLength(1);
    expectFocusOnMessage(text);
    expect(screen.getByRole("radio", { name: PICKED_POEM.label })).toBeChecked();

    answerReplaceWith({ ok: true, status: "replaced" });
    await confirm();

    expect(replaceHomeEntryAction).toHaveBeenCalledTimes(2);
    expect(dialog()).not.toBeInTheDocument();
    expectFocusOnMessage(ADD_TO_HOME_COPY.added);
  });

  // implements FR-8 of collapsible-collections-and-polish
  it("reads a call that threw as a failed one", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    answerFullLists();
    vi.mocked(replaceHomeEntryAction).mockRejectedValue(new Error("network"));
    renderControl();
    await press();
    await pick(PICKED_POEM.label);

    await confirm();

    expect(dialog()).toBeInTheDocument();
    expectFocusOnMessage(ADD_TO_HOME_COPY.failed);
  });

  // implements FR-8 of collapsible-collections-and-polish
  it("does not show an old failure when the dialog opens again", async () => {
    answerFullLists();
    answerReplaceWith({ ok: false, reason: "unavailable" });
    renderControl();
    await press();
    await pick(PICKED_POEM.label);
    await confirm();
    await cancelWithButton();
    await settleClose();

    await press();

    expect(dialog()).toBeInTheDocument();
    expect(screen.queryByText(ADD_TO_HOME_COPY.failed)).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: PICKED_POEM.label })).not.toBeChecked();
  });

  const cancelWays = [
    ["the cancel button", () => cancelWithButton()],
    ["the corner button", () => cancelWithButton(REPLACE_HOME_ENTRY_COPY.close)],
    [
      "Escape",
      () => {
        const openDialog = screen.getByRole<HTMLDialogElement>("dialog");
        const cancelEvent = createEvent("cancel", openDialog, { cancelable: true });
        fireEvent(openDialog, cancelEvent);
        if (!cancelEvent.defaultPrevented) act(() => openDialog.close());
      },
    ],
    [
      "a press outside",
      () => {
        const openDialog = screen.getByRole("dialog");
        fireEvent.pointerDown(openDialog);
        fireEvent.click(openDialog);
      },
    ],
  ] as const;

  // implements FR-8 of collapsible-collections-and-polish
  it.each(cancelWays)("writes nothing when cancelled with %s, and focus is back on the button", async (_way, cancel) => {
    answerFullLists();
    renderControl();
    await press();
    await pick(PICKED_POEM.label);

    await cancel();
    await settleClose();

    expect(dialog()).not.toBeInTheDocument();
    expect(replaceHomeEntryAction).not.toHaveBeenCalled();
    expect(button()).toHaveFocus();
  });

  // implements FR-8 of collapsible-collections-and-polish
  it.each(["offline", "slow"] as const)(
    "gives focus back to the button on a connection that is %s, where a press does nothing",
    async (status) => {
      answerFullLists();
      const control = renderControl();
      await press();
      connection.status = status;
      control.refresh(false);
      expect(screen.getByRole("button", { name: REPLACE_HOME_ENTRY_COPY.confirm })).toBeDisabled();

      await cancelWithButton();
      await settleClose();
      expect(button()).toHaveFocus();
      await press();

      expect(addHomePoemAction).toHaveBeenCalledOnce();
      expect(dialog()).not.toBeInTheDocument();

      connection.status = "online";
      control.refresh(false);
      await press();
      expect(addHomePoemAction).toHaveBeenCalledTimes(2);
    },
  );
});

describe("AddToHomeButton's dialog on a page the app keeps", () => {
  // implements FR-8 of collapsible-collections-and-polish
  it("is closed when the page is left, writes nothing and moves no focus", async () => {
    answerFullLists();
    const page = renderOnKeptPage();
    await press();
    await pick(PICKED_POEM.label);

    await page.leave();
    expectNoOpenDialog();
    expect(elsewhere()).toHaveFocus();
    page.comeBack(false);

    expectNoOpenDialog();
    expect(elsewhere()).toHaveFocus();
    expect(replaceHomeEntryAction).not.toHaveBeenCalled();

    await press();
    expect(dialog()).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: PICKED_POEM.label })).not.toBeChecked();
  });

  // implements FR-8 of collapsible-collections-and-polish
  it.each([
    ["replaced", { ok: true, status: "replaced" }, true],
    ["a changed list", { ok: true, status: "stale" }, false],
    ["a failed call", { ok: false, reason: "unavailable" }, false],
  ] as const)("shows nothing of %s that came while the page was hidden", async (_case, answer, isChosen) => {
    answerFullLists();
    const finish = holdReplace();
    const page = renderOnKeptPage();
    await press();
    await pick(PICKED_POEM.label);
    await confirm();

    await page.leave();
    expectNoOpenDialog();
    await finish(answer);
    page.comeBack(isChosen);
    await settleClose();

    expectNoOpenDialog();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(elsewhere()).toHaveFocus();
    if (isChosen) expect(button()).not.toBeInTheDocument();
    else expect(button()).toBeEnabled();
  });

  // implements FR-8 of collapsible-collections-and-polish
  it.each([
    ["replaced", { ok: true, status: "replaced" }, true],
    ["a changed list", { ok: true, status: "stale" }, false],
    ["a failed call", { ok: false, reason: "unavailable" }, false],
  ] as const)("shows nothing of %s that came after the return", async (_case, answer, isChosen) => {
    answerFullLists();
    const finish = holdReplace();
    const page = renderOnKeptPage();
    await press();
    await pick(PICKED_POEM.label);
    await confirm();

    await page.leave();
    page.comeBack(false);
    await settleClose();
    expectNoOpenDialog();
    expect(button()).toBeDisabled();
    await finish(answer);
    page.refresh(isChosen);
    await settleClose();

    expectNoOpenDialog();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(elsewhere()).toHaveFocus();
    if (isChosen) expect(button()).not.toBeInTheDocument();
    else expect(button()).toBeEnabled();
  });

  // implements FR-8 of collapsible-collections-and-polish
  it.each(["while the page was hidden", "after the return"])(
    "does not open for an add whose answer came %s",
    async (moment) => {
      const finish = holdAdd();
      const page = renderOnKeptPage();
      await press();

      await page.leave();
      if (moment === "after the return") page.comeBack(false);
      await finish({ ok: true, status: "limit-reached", entries: chosenPoems });
      page.comeBack(false);

      expectNoOpenDialog();
      expect(elsewhere()).toHaveFocus();
      expect(button()).toBeEnabled();
    },
  );
});
