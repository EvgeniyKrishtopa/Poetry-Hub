"use server";

import { HOME_ENTRY_OPERATION } from "../model/home-entry.constants";
import { replaceHomeEntrySchema } from "../model/home-entry.schema";
import type { HomeActionResult, HomeReplaceStatus } from "../model/home-entry.types";

import { adminActionClient } from "./action-client";
import { runHomeWrite } from "./run-home-write";

/**
 * Puts a poem or an author in the place of a chosen one: validate, check the session, call `admin_replace_home_entry`.
 * `replaced` expires `HOME_FEATURED_TAG` and refreshes; `already-in-list` and `stale` only refresh, so the page follows
 * the real list; `not-found` does neither.
 */
export const replaceHomeEntryAction = adminActionClient
  .inputSchema(replaceHomeEntrySchema)
  .action(async ({ parsedInput }): Promise<HomeActionResult<HomeReplaceStatus>> => {
    return runHomeWrite({ operation: HOME_ENTRY_OPERATION.replace, input: parsedInput });
  });
