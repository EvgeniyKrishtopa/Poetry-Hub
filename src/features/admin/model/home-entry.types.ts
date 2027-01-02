import type { z } from "zod";

import type { AdminFailure } from "./admin.types";
import type { HOME_DB_STATUS } from "./home-entry.constants";
import type {
  homeAddAnswerSchema,
  homeMoveAnswerSchema,
  homeRemoveAnswerSchema,
  homeReplaceAnswerSchema,
} from "./home-entry-rpc.schema";

/** Which of the two lists an entry belongs to; an entry never moves between them (FR-9). */
export type HomeEntryKind = "poem" | "author";

/** One chosen poem or author as `admin_list_home_entries` returns it (design D2). */
export interface HomeEntry {
  readonly kind: HomeEntryKind;
  readonly id: string;
  /** 1 to `HOME_ENTRY_LIMIT`. */
  readonly position: number;
  /** False when the author is no longer public: the home page skips the entry but the admin still sees it (FR-11). */
  readonly shown: boolean;
  /** The poem's title, or the author's name. */
  readonly label: string;
  /** The poem's author's name; `null` for an author entry. */
  readonly authorName: string | null;
}

export interface AddHomePoemInput {
  readonly poemId: string;
}

export interface AddHomeAuthorInput {
  /** The author's profile id, the id the public pages know. */
  readonly authorProfileId: string;
}

export interface MoveHomeEntryInput {
  readonly kind: HomeEntryKind;
  readonly id: string;
  /** Where the browser saw the entry; a different stored position is `stale` (design D2). */
  readonly fromPosition: number;
  readonly toPosition: number;
}

export interface RemoveHomeEntryInput {
  readonly kind: HomeEntryKind;
  readonly id: string;
}

export interface ReplaceHomeEntryInput {
  readonly kind: HomeEntryKind;
  /** The new poem or author. */
  readonly id: string;
  /** The chosen entry whose place it takes. */
  readonly replacedId: string;
}

// Each status union is what its function's answer schema admits, so the two cannot drift apart.
export type HomeAddStatus = z.infer<typeof homeAddAnswerSchema>["status"];

export type HomeMoveStatus = z.infer<typeof homeMoveAnswerSchema>["status"];

export type HomeRemoveStatus = z.infer<typeof homeRemoveAnswerSchema>["status"];

export type HomeReplaceStatus = z.infer<typeof homeReplaceAnswerSchema>["status"];

/** A write's answer: the database's status, or why the call failed. A failure is a value, never a throw. */
export type HomeWriteResult<Status extends string> =
  | { readonly ok: true; readonly status: Status }
  | { readonly ok: false; readonly failure: AdminFailure };

/**
 * Why an action did not reach the database's answer: a refused admin check, an ended session, or an outage. A
 * rejected input never gets here: the ids come from the page, and the action client answers it with no data.
 */
export type HomeFailureReason = "forbidden" | "unauthenticated" | "unavailable";

/** What an action returns to the client: the database's status, or the reason it stopped (never a throw). */
export type HomeActionResult<Status extends string> =
  | { readonly ok: true; readonly status: Status }
  | { readonly ok: false; readonly reason: HomeFailureReason };

/**
 * What an add returns. A full list comes with its entries, so the admin can pick the one to replace at once; they are
 * null when that second read failed, and only the limit can be named then.
 */
export type HomeAddResult =
  | { readonly ok: true; readonly status: Exclude<HomeAddStatus, typeof HOME_DB_STATUS.limitReached> }
  | {
      readonly ok: true;
      readonly status: typeof HOME_DB_STATUS.limitReached;
      readonly entries: readonly HomeEntry[] | null;
    }
  | { readonly ok: false; readonly reason: HomeFailureReason };

/** Both lists in position order, or why they could not be read (FR-9). */
export type HomeEntriesResult =
  | { readonly ok: true; readonly poems: readonly HomeEntry[]; readonly authors: readonly HomeEntry[] }
  | { readonly ok: false; readonly failure: AdminFailure };
