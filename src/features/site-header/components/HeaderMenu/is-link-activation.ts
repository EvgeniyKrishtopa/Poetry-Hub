import type { MouseEvent } from "react";

const PRIMARY_BUTTON = 0;

/**
 * A plain click on a link: no modifier asking for a new tab or window. A cancelled event still counts, because
 * `next/link` cancels the click it navigates itself.
 */
export function isLinkActivation(event: MouseEvent): boolean {
  const withModifier = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  if (event.button !== PRIMARY_BUTTON || withModifier) return false;
  const target = event.target;
  if (!(target instanceof Element)) return false;
  return target.closest("a[href]") !== null;
}
