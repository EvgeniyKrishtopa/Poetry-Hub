"use client";

import { type RefObject, useEffect, useRef } from "react";

import type { FocusTarget } from "../model/work-ordering.types";

interface UseFocusRepair {
  /** The board's root. Targets are looked up inside it: a hidden kept page can hold the same poem's handle. */
  readonly rootRef: RefObject<HTMLDivElement | null>;
  /** Asks for focus on `target` after the next render that can give it. */
  readonly queueFocus: (target: FocusTarget) => void;
}

function findByData(root: HTMLElement, attribute: string, id: string): HTMLButtonElement | null {
  return root.querySelector<HTMLButtonElement>(`button[${attribute}="${CSS.escape(id)}"]`);
}

function findTarget(root: HTMLElement, target: FocusTarget): HTMLElement | null {
  if (target.kind === "alert") return root.querySelector<HTMLElement>("[data-move-alert]");

  const handle = target.kind === "item" ? findByData(root, "data-handle", target.itemId) : null;
  if (handle !== null || target.collectionId === null) return handle;
  return findByData(root, "data-collection-toggle", target.collectionId);
}

/** Whether a later render will still make the target ready: a disabled handle, or an alert not rendered yet. */
function isComing(element: HTMLElement | null, target: FocusTarget): boolean {
  if (element === null) return target.kind === "alert";
  return element.matches(":disabled");
}

/**
 * Puts focus back after a drag (FR-6, FR-7, FR-11): on the moved item's handle, on the button of the closed collection
 * it went into, or on the alert of a refused move. A handle that moved between lists remounts and a disabled one can't
 * take focus, so the request is answered after a render; the library's own `restoreFocus` is off for that reason.
 *
 * Each request is answered or dropped once. A target that is gone is not waited for: it would pull focus later, when
 * the author opens that collection. Next keeps a recently left page mounted but hidden, and hiding it drops the request
 * too, so a board that comes back never moves focus.
 */
export function useFocusRepair(): UseFocusRepair {
  const rootRef = useRef<HTMLDivElement>(null);
  const isShownRef = useRef(false);
  const pendingTargetRef = useRef<FocusTarget | null>(null);

  useEffect(() => {
    isShownRef.current = true;
    return () => {
      isShownRef.current = false;
      pendingTargetRef.current = null;
    };
  }, []);

  function queueFocus(target: FocusTarget) {
    if (isShownRef.current) pendingTargetRef.current = target;
  }

  useEffect(() => {
    const root = rootRef.current;
    const target = pendingTargetRef.current;
    if (root === null || target === null) return;

    const element = findTarget(root, target);
    if (isComing(element, target)) return;
    pendingTargetRef.current = null;
    element?.focus();
  });

  return { rootRef, queueFocus };
}
