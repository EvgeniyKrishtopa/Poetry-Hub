import { ILLUSTRATION_MAX_HEIGHT_VH } from "./poem.constants";
import type { IllustrationSize } from "./poem.types";

/** The inline style that holds an illustration's box from its stored size (web-vitals-and-search-visibility D4). */
export interface HeldBoxStyle {
  readonly aspectRatio: string;
  readonly width: string;
}

/**
 * The box the loaded picture takes: the stored ratio, as wide as the column, and when that would stand taller than
 * the viewport share, narrower to match. A picture narrower than the column is scaled up to it, so the file's own
 * pixel width never caps the box.
 */
export function getHeldBoxStyle(size: IllustrationSize): HeldBoxStyle {
  const ratio = `${size.width} / ${size.height}`;
  return {
    aspectRatio: ratio,
    width: `min(100%, calc(${ILLUSTRATION_MAX_HEIGHT_VH}vh * ${ratio}))`,
  };
}
