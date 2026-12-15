import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import type { PoemRow, PoemSummaryRow } from "../model/poem-row.schema";
import { POEM_ILLUSTRATIONS_BUCKET } from "../model/poem.constants";
import type { IllustrationSize, Poem } from "../model/poem.types";
import type { PoemSummary } from "../model/poem-summary.types";

/** `YYYY-MM-DD` is the first ten characters of an ISO timestamp. */
const ISO_DATE_LENGTH = 10;

/** The UTC date of a timestamp, so the server's time zone never shifts the day (FR-9). */
function utcDate(timestamp: string): string {
  return new Date(timestamp).toISOString().slice(0, ISO_DATE_LENGTH);
}

/** The public URL of a stored illustration: a string build, no request (design D3). */
function illustrationPublicUrl(supabase: SupabaseClient, path: string | null): string | null {
  return path === null ? null : supabase.storage.from(POEM_ILLUSTRATIONS_BUCKET).getPublicUrl(path).data.publicUrl;
}

/** The stored pair as one value, or `null` when either half is missing (the database check allows only both or neither). */
function illustrationSizeOf(row: PoemRow): IllustrationSize | null {
  const { illustration_width: width, illustration_height: height } = row;
  if (width === null || height === null) return null;
  return { width, height };
}

/** A checked summary row → `PoemSummary`: the illustration's public-bucket URL, the timestamp as sent. */
export function toPoemSummary(supabase: SupabaseClient, row: PoemSummaryRow): PoemSummary {
  return {
    id: row.id,
    authorId: row.author_id,
    title: row.title,
    illustrationUrl: illustrationPublicUrl(supabase, row.illustration_path),
    createdAt: row.created_at,
  };
}

/** A checked row → `Poem`: the illustration's public-bucket URL and the UTC dates of `created_at` and `updated_at` (design D3). */
export function toPoem(supabase: SupabaseClient, row: PoemRow): Poem {
  return {
    id: row.id,
    title: row.title,
    text: row.text,
    illustrationUrl: illustrationPublicUrl(supabase, row.illustration_path),
    illustrationSize: illustrationSizeOf(row),
    publishedAt: utcDate(row.created_at),
    modifiedAt: utcDate(row.updated_at),
    genreId: row.genre_id,
    collectionId: row.collection_id,
  };
}
