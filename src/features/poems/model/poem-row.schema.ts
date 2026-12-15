import { z } from "zod";

/**
 * A UUID in the canonical lowercase spelling the database returns. Poem URLs match ids exactly, so
 * an uppercase spelling is an unknown poem (author-poems FR-5), and junk never becomes a cache key or
 * reaches the database (design D3).
 */
export const lowercaseUuidSchema = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/);

/** One `public.poems` row as the public read selects it (design D3). */
export const poemRowSchema = z.object({
  id: lowercaseUuidSchema,
  title: z.string().min(1),
  text: z.string().min(1),
  genre_id: z.string().min(1).nullable(),
  illustration_path: z.string().min(1).nullable(),
  // Both or neither: the database check keeps them a pair (web-vitals-and-search-visibility D3).
  illustration_width: z.number().int().positive().nullable(),
  illustration_height: z.number().int().positive().nullable(),
  // PostgREST sends `timestamptz` with an offset, e.g. `2026-10-01T23:30:00+00:00`.
  created_at: z.iso.datetime({ offset: true }),
  // The time of the last save of the poem's own fields, never of a move or a reorder (web-vitals-and-search-visibility D7).
  updated_at: z.iso.datetime({ offset: true }),
  // The collection the poem belongs to, `null` for a free poem (public-collections D3).
  collection_id: lowercaseUuidSchema.nullable(),
});

export type PoemRow = z.infer<typeof poemRowSchema>;

/** One `public.poems` row as the home page's reads select it: no text (home-page-sections design D3). */
export const poemSummaryRowSchema = z.object({
  id: lowercaseUuidSchema,
  author_id: lowercaseUuidSchema,
  title: z.string().min(1),
  illustration_path: z.string().min(1).nullable(),
  created_at: z.iso.datetime({ offset: true }),
});

export type PoemSummaryRow = z.infer<typeof poemSummaryRowSchema>;

/** One `public.poems` row as the sitemap's read selects it: the ids and the time of the last save. */
export const poemRefRowSchema = z.object({
  id: lowercaseUuidSchema,
  author_id: lowercaseUuidSchema,
  collection_id: lowercaseUuidSchema.nullable(),
  updated_at: z.iso.datetime({ offset: true }),
});

export type PoemRefRow = z.infer<typeof poemRefRowSchema>;
