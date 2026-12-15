/** The URL segment under an author page that holds the author's poems: `/authors/<id>/poems`. */
export const POEMS_SEGMENT = "poems";

/** The illustration's intrinsic size: 16:9, the poem page's full column width (design D5). */
export const ILLUSTRATION_WIDTH = 800;
export const ILLUSTRATION_HEIGHT = 450;

/**
 * `next/image` sizes for the illustration: the content of the 896 px page column once the viewport is
 * that wide, below it the viewport minus the page's side padding (16 to 24 px each side).
 */
export const ILLUSTRATION_SIZES = "(min-width: 896px) 848px, calc(100vw - 2rem)";

/**
 * The public Storage bucket of poem illustrations (design D2). The read maps a stored path to its
 * public URL; poem-management uploads into the same bucket.
 */
export const POEM_ILLUSTRATIONS_BUCKET = "poem-illustrations";

/** The `public.poems` columns the home page's reads select: a summary has no text (home-page-sections design D3). */
export const POEM_SUMMARY_COLUMNS = "id, author_id, title, illustration_path, created_at";

/** The `public.poems` columns the public read selects (design D3). */
export const POEM_COLUMNS =
  "id, title, text, genre_id, illustration_path, illustration_width, illustration_height, created_at, updated_at, collection_id";

/** The tallest the illustration may be, as a share of the viewport height (author-poems FR-4). */
export const ILLUSTRATION_MAX_HEIGHT_VH = 80;
