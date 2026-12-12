/** What the sitemap needs of a public poem: the ids of its page and collection page, and its last change. */
export interface PublicPoemRef {
  /** Lowercase UUID. */
  readonly id: string;
  /** The lowercase UUID of the poem's author (a public profile). */
  readonly authorId: string;
  /** The lowercase UUID of the poem's collection, or `null` for a free poem. */
  readonly collectionId: string | null;
  /** When the poem was created or last saved, ISO 8601 with an offset. */
  readonly updatedAt: string;
}

/** Every public poem's references, or why they can't be read (seo-metadata design D5). */
export type PublicPoemRefsResult =
  | { readonly ok: true; readonly refs: readonly PublicPoemRef[] }
  | { readonly ok: false; readonly reason: "unavailable" };
