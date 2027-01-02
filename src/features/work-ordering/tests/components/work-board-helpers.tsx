import { act, render, screen, within } from "@testing-library/react";
import type { UserEvent } from "@testing-library/user-event";

import type { movePoemAction } from "../../actions/move-poem.actions";
import { SortableWorkBoard } from "../../components/SortableWorkBoard/SortableWorkBoard";
import type { Arrangement, MoveResult } from "../../model/work-ordering.types";
import { BOARD } from "../model/board-fixtures";

// What the board's component tests share. Each test file mocks the actions, the router and the connection itself.

export type PoemResponse = Awaited<ReturnType<typeof movePoemAction>>;

export function poemAnswer(result: MoveResult): PoemResponse {
  return { data: result } as PoemResponse;
}

interface Deferred<T> {
  readonly promise: Promise<T>;
  readonly resolve: (value: T) => void;
}

/** A promise the test settles by hand, to look at the board while the move is still sending. */
export function deferred<T>(): Deferred<T> {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((onResolve) => {
    resolve = onResolve;
  });
  return { promise, resolve };
}

export const poemHandle = (title: string) => screen.getByRole("button", { name: `Переместить произведение «${title}»` });
export const collectionHandle = (title: string) => screen.getByRole("button", { name: `Переместить сборник «${title}»` });
export const collectionToggle = (title: string) => screen.getByRole("button", { name: `Произведения сборника «${title}»` });
export const queryCollectionToggle = (title: string) =>
  screen.queryByRole("button", { name: `Произведения сборника «${title}»` });
export const liveRegion = () => document.querySelector<HTMLElement>('[aria-live="polite"]');

/** The titles of the links inside one list, in order. */
export function titlesIn(list: HTMLElement): string[] {
  return within(list)
    .getAllByRole("link")
    .map((link) => link.textContent ?? "");
}

export function collectionItem(title: string): HTMLElement {
  const item = screen.getByRole("link", { name: title }).closest("li");
  if (item === null) throw new Error(`no collection ${title}`);
  return item;
}

/** The list under a collection, `null` while it shows no poem. */
export function queryCollectionList(title: string): HTMLElement | null {
  return collectionItem(title).querySelector("ul");
}

export function collectionList(title: string): HTMLElement {
  const list = queryCollectionList(title);
  if (list === null) throw new Error(`no list under ${title}`);
  return list;
}

/** The library attaches its keydown listener one tick after Space, so the first arrow would be lost without this. */
export async function tick() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

export async function lift(user: UserEvent, handle: HTMLElement) {
  handle.focus();
  await user.keyboard(" ");
  await tick();
}

/**
 * Ends a drag a test left running. The library listens on the document until the drag ends, also after the board is
 * unmounted, so a Space of the next test would drop the old item and send its move.
 */
export function letGo() {
  act(() => {
    document.dispatchEvent(new KeyboardEvent("keydown", { code: "Escape" }));
  });
}

export async function press(user: UserEvent, key: string, times = 1) {
  for (let step = 0; step < times; step += 1) {
    await user.keyboard(`{${key}}`);
  }
}

export function renderBoard(arrangement: Arrangement = BOARD) {
  const view = render(<SortableWorkBoard collections={arrangement.collections} freePoems={arrangement.freePoems} />);

  /** What the page's refresh does after an answer: the same board with the stored arrangement of now. */
  function refreshWith(stored: Arrangement) {
    view.rerender(<SortableWorkBoard collections={stored.collections} freePoems={stored.freePoems} />);
  }

  return { ...view, refreshWith };
}

/** The board with every collection that holds poems open: the author opened them. */
export async function renderOpenBoard(user: UserEvent, arrangement: Arrangement = BOARD) {
  const view = renderBoard(arrangement);
  const filled = arrangement.collections.filter((collection) => collection.poems.length > 0);
  for (const collection of filled) {
    const toggle = collectionToggle(collection.title);
    await user.click(toggle);
  }
  return view;
}
