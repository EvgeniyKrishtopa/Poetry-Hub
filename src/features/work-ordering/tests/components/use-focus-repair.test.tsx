import { act, render, screen } from "@testing-library/react";
import { Activity } from "react";
import { describe, expect, it } from "vitest";

import { useFocusRepair } from "../../hooks/use-focus-repair";
import type { FocusTarget } from "../../model/work-ordering.types";

const MOVED_POEM: FocusTarget = { kind: "item", itemId: "a", collectionId: "autumn" };
const CLOSED_COLLECTION: FocusTarget = { kind: "collection", collectionId: "autumn" };
const ALERT: FocusTarget = { kind: "alert" };

interface BoardState {
  readonly hasHandle?: boolean;
  readonly isHandleDisabled?: boolean;
  readonly hasToggle?: boolean;
  readonly hasAlert?: boolean;
  readonly isShown?: boolean;
}

function renderProbe(initial: BoardState) {
  let queueFocus: (target: FocusTarget) => void = () => undefined;

  function Board({ hasHandle = false, isHandleDisabled = false, hasToggle = false, hasAlert = false }: BoardState) {
    const repair = useFocusRepair();
    queueFocus = repair.queueFocus;
    return (
      <div ref={repair.rootRef}>
        {hasAlert && <div data-move-alert data-testid="alert" tabIndex={-1} />}
        {hasToggle && <button data-collection-toggle="autumn">toggle</button>}
        {hasHandle && (
          <button data-handle="a" disabled={isHandleDisabled}>
            handle
          </button>
        )}
      </div>
    );
  }

  const page = (state: BoardState) => (
    <>
      {/* Another kept page holds the same poem and collection, earlier in the document. */}
      <button data-handle="a">other handle</button>
      <button data-collection-toggle="autumn">other toggle</button>
      <Activity mode={state.isShown === false ? "hidden" : "visible"}>
        <Board {...state} />
      </Activity>
    </>
  );

  const view = render(page(initial));
  return {
    queue: (target: FocusTarget) => act(() => queueFocus(target)),
    update: (state: BoardState) => view.rerender(page(state)),
  };
}

const handle = () => screen.getByRole("button", { name: "handle" });
const toggle = () => screen.getByRole("button", { name: "toggle" });

describe("useFocusRepair", () => {
  // implements FR-7 of drag-and-drop-ordering
  // implements FR-4 of collapsible-collections-and-polish: inside its own board only
  it("focuses the moved item's handle in its own board", () => {
    const board = renderProbe({ hasHandle: true, hasToggle: true });

    board.queue(MOVED_POEM);
    board.update({ hasHandle: true, hasToggle: true });

    expect(handle()).toHaveFocus();
  });

  it("waits while the handle is disabled, then focuses it", () => {
    const board = renderProbe({ hasHandle: true, isHandleDisabled: true });

    board.queue(MOVED_POEM);
    board.update({ hasHandle: true, isHandleDisabled: true });
    expect(handle()).not.toHaveFocus();

    board.update({ hasHandle: true });
    expect(handle()).toHaveFocus();
  });

  // implements FR-4 of collapsible-collections-and-polish
  it("focuses the button of a collection that was closed at the drop, its poem's handle there or not", () => {
    const board = renderProbe({ hasHandle: true, hasToggle: true });

    board.queue(CLOSED_COLLECTION);
    board.update({ hasHandle: true, hasToggle: true });

    expect(toggle()).toHaveFocus();
  });

  // implements FR-4 of collapsible-collections-and-polish
  it("focuses the collection's button when the handle is gone", () => {
    const board = renderProbe({ hasToggle: true });

    board.queue(MOVED_POEM);
    board.update({ hasToggle: true });

    expect(toggle()).toHaveFocus();
  });

  // implements FR-4 of collapsible-collections-and-polish: nothing pulls focus when a collection is opened later
  it("drops a request whose target is gone instead of waiting for it", () => {
    const board = renderProbe({});

    board.queue(MOVED_POEM);
    board.update({});
    board.update({ hasHandle: true, hasToggle: true });

    expect(document.body).toHaveFocus();
  });

  // implements FR-6 of drag-and-drop-ordering
  it("focuses the alert once it is rendered, even if another render comes first", () => {
    const board = renderProbe({});

    board.queue(ALERT);
    board.update({});
    board.update({ hasAlert: true });

    expect(screen.getByTestId("alert")).toHaveFocus();
  });

  // implements FR-4 of collapsible-collections-and-polish
  it("answers a request once: a later render leaves focus alone", () => {
    const board = renderProbe({ hasHandle: true });
    board.queue(MOVED_POEM);
    board.update({ hasHandle: true });

    act(() => handle().blur());
    board.update({ hasHandle: true });

    expect(handle()).not.toHaveFocus();
  });

  // implements FR-4 of collapsible-collections-and-polish
  it("drops a request the board is hidden with", () => {
    const board = renderProbe({ hasHandle: true, isHandleDisabled: true });
    board.queue(MOVED_POEM);

    board.update({ hasHandle: true, isHandleDisabled: true, isShown: false });
    board.update({ hasHandle: true });

    expect(handle()).not.toHaveFocus();
  });

  // implements FR-4 of collapsible-collections-and-polish
  it("ignores an answer that comes while the board is hidden", () => {
    const board = renderProbe({ hasHandle: true });
    board.update({ hasHandle: true, isShown: false });

    board.queue(MOVED_POEM);
    board.update({ hasHandle: true });

    expect(handle()).not.toHaveFocus();
  });
});
