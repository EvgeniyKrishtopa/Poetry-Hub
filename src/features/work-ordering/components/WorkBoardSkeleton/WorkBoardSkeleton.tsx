import { WORK_BOARD_COPY } from "../../model/work-ordering-messages";
// The real lists' grid, lines and paddings: they don't move when they replace the placeholders.
import itemStyles from "../BoardCollectionItem/BoardCollectionItem.module.css";
import listStyles from "../BoardPoemList/BoardPoemList.module.css";
import rowStyles from "../BoardRow/BoardRow.module.css";
import { BoardSectionHeading } from "../BoardSectionHeading/BoardSectionHeading";

const SKELETON_BLOCK = "bg-surface animate-pulse motion-reduce:animate-none";
/** A 14 px bar in the 20 px line of a small text. */
const SMALL_TEXT_BAR = `${SKELETON_BLOCK} my-0.75 h-3.5 rounded`;

// Three closed collections, then two free poems.
const COLLECTION_TITLE_WIDTHS = ["w-1/2", "w-3/5", "w-2/5"] as const;
const FREE_ROW_WIDTHS = ["w-44", "w-36"] as const;

/** The board's loading state: the total's line, the section heading, closed collections, and free poems. */
export function WorkBoardSkeleton() {
  return (
    <div className="flex flex-col gap-4 self-stretch">
      {/* Absolutely positioned (`sr-only`), so it adds no flex gap. */}
      <span role="status" className="sr-only">
        {WORK_BOARD_COPY.loading}
      </span>
      <div aria-hidden="true" className="flex flex-col gap-4">
        <div data-skeleton className={`${SMALL_TEXT_BAR} w-45`} />
        <BoardSectionHeading />
        <div className="border-t border-border">
          {COLLECTION_TITLE_WIDTHS.map((width) => (
            <div key={width} className={itemStyles.collection}>
              <div className={rowStyles.collection}>
                <div data-skeleton className={`${SKELETON_BLOCK} size-8 rounded-md`} />
                <div data-skeleton className={`${SKELETON_BLOCK} my-1.75 h-4.5 rounded ${width}`} />
                <div className={`${rowStyles.count} text-sm`}>
                  <div data-skeleton className={`${SMALL_TEXT_BAR} w-26`} />
                </div>
                <div data-skeleton className={`${SKELETON_BLOCK} size-8 rounded-full`} />
              </div>
            </div>
          ))}
        </div>
        <div className={listStyles.free}>
          {FREE_ROW_WIDTHS.map((width) => (
            <div key={width} className={rowStyles.poem}>
              <div data-skeleton className={`${SKELETON_BLOCK} size-8 rounded-md`} />
              <div data-skeleton className={`${SKELETON_BLOCK} h-6 rounded ${width}`} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
