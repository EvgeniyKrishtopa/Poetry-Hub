export interface AuthorPoemsTotalProps {
  /** The author route's `id` param; the line renders inside `AuthorPage`'s boundary, above the two sections. */
  readonly authorId: Promise<string>;
}
