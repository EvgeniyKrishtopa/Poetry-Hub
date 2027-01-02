import { COLLECTION_FORM_COPY } from "../../model/collection-management-messages";

const SKELETON_BLOCK = "bg-surface animate-pulse motion-reduce:animate-none";

/** The description's two text lines (artboard 32: 56 and 40 % of the column). */
const TEXT_LINE_WIDTHS = ["w-9/16", "w-2/5"] as const;

const POEM_TITLE_WIDTHS = ["w-2/5", "w-1/2", "w-1/3"] as const;

/** The edit link's and the delete button's widths (artboard 32: 196 and 148 px). */
const BUTTON_WIDTHS = ["w-49", "w-37"] as const;

/** The collection page's loading state: bars for the title, its line, the description, the poems with their handles and the buttons. */
export function CollectionPageSkeleton() {
  return (
    <div className="flex flex-col gap-block">
      {/* Absolutely positioned (`sr-only`), so it adds no flex gap. */}
      <span role="status" className="sr-only">
        {COLLECTION_FORM_COPY.loading}
      </span>
      <div aria-hidden="true" className="flex flex-col gap-2">
        <div data-skeleton className={`${SKELETON_BLOCK} h-10 w-70 max-w-full rounded`} />
        {/* A 14 px bar in the 20 px line of a small text. */}
        <div data-skeleton className={`${SKELETON_BLOCK} my-0.75 h-3.5 w-45 rounded`} />
      </div>
      <div aria-hidden="true" className="flex flex-col gap-3">
        {TEXT_LINE_WIDTHS.map((width) => (
          <div key={width} data-skeleton className={`${SKELETON_BLOCK} h-5 rounded ${width}`} />
        ))}
      </div>
      <div aria-hidden="true" className="flex flex-col gap-4">
        {/* A bar, not the heading's text: an empty collection has no heading. */}
        <div data-skeleton className={`${SKELETON_BLOCK} h-8 w-45 rounded`} />
        {/* Rows 40 px apart, as in the list. */}
        <div className="flex flex-col gap-2">
          {POEM_TITLE_WIDTHS.map((width) => (
            <div key={width} data-skeleton-row className="flex items-center gap-2.5">
              <div data-skeleton className={`${SKELETON_BLOCK} size-8 rounded-md`} />
              <div data-skeleton className={`${SKELETON_BLOCK} h-5 rounded ${width}`} />
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="flex flex-wrap gap-2">
        {BUTTON_WIDTHS.map((width) => (
          <div key={width} data-skeleton className={`${SKELETON_BLOCK} h-9 rounded-full ${width}`} />
        ))}
      </div>
    </div>
  );
}
